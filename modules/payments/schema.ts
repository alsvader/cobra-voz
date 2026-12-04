import { z } from "zod";
import {
  parseAmountToCents,
  pesosNumberToCents,
} from "@/modules/charges/amount";
import {
  MAX_CONCEPT_LENGTH,
  normalizeConcept,
} from "@/modules/charges/concept";

/**
 * Aviso de pago de Pey. La documentación vigente (webhook `codi.qr.payment_received`,
 * noviembre 2026) manda `amount` numérico en pesos, `numRef` como texto,
 * `datePaid` en segundos Unix y `concept` (lo que vio el pagador). `metadata`
 * no se usa como concepto: puede traer la cuenta.
 * Se siguen aceptando `amount` en texto y `paidAt` ISO: es la forma que ya
 * usan las pruebas locales. Un número que no cae en dos decimales se rechaza.
 */
const noticeFields = {
  transactionId: z.string().trim().min(1).max(128),
  amount: z.union([z.string().trim().min(1), z.number()]),
  numRef: z.union([
    z.number().int().min(0).max(9_999_999),
    z.string().regex(/^[0-9]{1,7}$/),
  ]),
  bankAccountId: z.string().trim().min(1).max(128),
  paidAt: z.string().optional(),
  datePaid: z.number().optional(),
};

const qrNoticeSchema = z.object({
  type: z.literal("codi.qr.payment_received"),
  codiQrId: z.string().trim().min(1).max(128),
  ...noticeFields,
});

const pushNoticeSchema = z.object({
  type: z.literal("codi.pn.payment_received"),
  ...noticeFields,
});

const MIN_UNIX_SECONDS = 1_500_000_000;
const MAX_UNIX_SECONDS = 4_000_000_000;

type NoticeCore = {
  transactionId: string;
  amountCents: number;
  numRef: number;
  /** Concepto del aviso. Null si no vino, venía vacío o pasaba de 140. */
  concept: string | null;
  bankAccountId: string;
  paidAt: Date;
  /** `metadata.externalMetadata.chargeId`, si Pey lo devolvió. */
  chargeId: string | null;
};

export type PeyPaymentNotice =
  | (NoticeCore & { kind: "qr"; codiQrId: string })
  | (NoticeCore & { kind: "pn" })
  | {
      kind: "link";
      paymentLinkId: string;
      /** Solo `paid` con una transacción usable cierra el cobro. */
      settles: boolean;
      transactionId: string | null;
      /** Dinero liquidado. `0` cuando el aviso no trae una transacción. */
      amountCents: number;
      /** Base del desglose, para compararla con el importe del cobro. */
      baseCents: number;
      paidAt: Date;
      chargeId: string | null;
    };

/**
 * Estado del enlace, normalizado a minúsculas. Pey no es consistente: el
 * ejemplo del webhook trae `PAID` y el OpenAPI del 2026-10-20 documenta
 * `PENDING|PROCESSING|PAID|PARTIAL`, pero la página del webhook describe
 * `paid`, `pending` y `processing`. En vez de enumerar cada forma, se recorta
 * y se pasa a minúsculas antes de validar. Un estado nuevo sigue rechazándose.
 */
const linkStatusSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.enum(["pending", "processing", "paid", "partial"]));

const linkNoticeSchema = z.object({
  type: z.literal("payment_link.status_updated"),
  paymentLinkId: z.string().trim().min(1).max(128),
  status: linkStatusSchema,
  clientReferenceId: z.string().trim().min(1).max(255).optional(),
  transactions: z.array(z.unknown()).optional(),
});

export function parsePeyPaymentNotice(
  body: unknown,
): { ok: true; notice: PeyPaymentNotice } | { ok: false } {
  const link = linkNoticeSchema.safeParse(body);
  if (link.success) return { ok: true, notice: linkNoticeOf(link.data, body) };

  const qr = qrNoticeSchema.safeParse(body);
  const push = qr.success ? null : pushNoticeSchema.safeParse(body);
  const parsed = qr.success ? qr : push;
  if (!parsed?.success) return { ok: false };

  const amountCents = noticeAmountCents(parsed.data.amount);
  const paidAt = noticePaidAt(parsed.data);
  if (amountCents == null || !paidAt) return { ok: false };

  const core: NoticeCore = {
    transactionId: parsed.data.transactionId,
    amountCents,
    numRef:
      typeof parsed.data.numRef === "number"
        ? parsed.data.numRef
        : Number(parsed.data.numRef),
    concept: readNoticeConcept(body),
    bankAccountId: parsed.data.bankAccountId,
    paidAt,
    chargeId: readExternalChargeId(body),
  };

  if (qr.success) {
    return {
      ok: true,
      notice: { kind: "qr", codiQrId: qr.data.codiQrId, ...core },
    };
  }
  return { ok: true, notice: { kind: "pn", ...core } };
}

function linkNoticeOf(
  data: z.infer<typeof linkNoticeSchema>,
  body: unknown,
): Extract<PeyPaymentNotice, { kind: "link" }> {
  const settles = data.status === "paid";
  const transaction = settles
    ? readSettledTransaction(data.transactions?.[0])
    : null;
  const reference = data.clientReferenceId ?? readExternalChargeId(body);
  return {
    kind: "link",
    paymentLinkId: data.paymentLinkId,
    settles: transaction != null,
    transactionId: transaction?.transactionId ?? null,
    amountCents: transaction?.amountCents ?? 0,
    baseCents: transaction?.baseCents ?? 0,
    paidAt: transaction?.paidAt ?? new Date(0),
    chargeId: reference,
  };
}

function readSettledTransaction(item: unknown): {
  transactionId: string;
  amountCents: number;
  baseCents: number;
  paidAt: Date;
} | null {
  if (!item || typeof item !== "object") return null;
  const record = item as {
    transactionId?: unknown;
    amount?: unknown;
    datePaid?: unknown;
    paidAt?: unknown;
    amountBreakdown?: unknown;
  };
  if (typeof record.transactionId !== "string") return null;
  const transactionId = record.transactionId.trim();
  if (!transactionId || transactionId.length > 128) return null;
  const amountCents = noticeAmountCents(
    typeof record.amount === "number" || typeof record.amount === "string"
      ? record.amount
      : "",
  );
  if (amountCents == null) return null;
  const breakdown = record.amountBreakdown;
  const baseRaw =
    breakdown &&
    typeof breakdown === "object" &&
    ((breakdown as { base?: unknown }).base ?? null);
  const baseCents =
    typeof baseRaw === "number" || typeof baseRaw === "string"
      ? noticeAmountCents(baseRaw)
      : amountCents;
  if (baseCents == null) return null;
  const paidAt = noticePaidAt({
    paidAt: typeof record.paidAt === "string" ? record.paidAt : undefined,
    datePaid: typeof record.datePaid === "number" ? record.datePaid : undefined,
  });
  if (!paidAt) return null;
  return { transactionId, amountCents, baseCents, paidAt };
}

/** El concepto de primer nivel. Un texto inválido no rechaza el pago. */
function readNoticeConcept(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const concept = (body as { concept?: unknown }).concept;
  if (typeof concept !== "string") return null;
  const normalized = normalizeConcept(concept);
  if (!normalized || normalized.length > MAX_CONCEPT_LENGTH) return null;
  return normalized;
}

function readExternalChargeId(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const metadata = (body as { metadata?: unknown }).metadata;
  if (!metadata || typeof metadata !== "object") return null;
  const external = (metadata as { externalMetadata?: unknown })
    .externalMetadata;
  if (!external || typeof external !== "object") return null;
  const chargeId = (external as { chargeId?: unknown }).chargeId;
  if (typeof chargeId !== "string") return null;
  const trimmed = chargeId.trim();
  if (!trimmed || trimmed.length > 128) return null;
  return trimmed;
}

function noticeAmountCents(amount: string | number): number | null {
  if (typeof amount === "number") {
    const parsed = pesosNumberToCents(amount);
    return parsed.ok ? parsed.cents : null;
  }
  const parsed = parseAmountToCents(amount);
  return parsed.ok ? parsed.cents : null;
}

function noticePaidAt(data: {
  paidAt?: string;
  datePaid?: number;
}): Date | null {
  if (data.datePaid != null) {
    if (
      !Number.isInteger(data.datePaid) ||
      data.datePaid < MIN_UNIX_SECONDS ||
      data.datePaid > MAX_UNIX_SECONDS
    ) {
      return null;
    }
    return new Date(data.datePaid * 1000);
  }
  if (!data.paidAt || Number.isNaN(Date.parse(data.paidAt))) return null;
  return new Date(data.paidAt);
}
