import type { Metadata } from "next";
import { TriangleAlert } from "lucide-react";
import {
  PaymentReturnCard,
  PaymentReturnFrame,
} from "@/components/charge/payment-return";

export const metadata: Metadata = {
  title: "Pago no enviado",
  description:
    "Regresaste sin completar el pago. El comercio sigue esperando la confirmación del banco.",
};

export default function PaymentLinkCancelledPage() {
  return (
    <PaymentReturnFrame>
      <PaymentReturnCard
        icon={TriangleAlert}
        tone="warning"
        title="Pago no enviado"
      >
        Si el enlace sigue vigente, puedes abrirlo de nuevo desde el mensaje
        original.
      </PaymentReturnCard>
    </PaymentReturnFrame>
  );
}
