import type { Metadata } from "next";
import { Info } from "lucide-react";
import {
  PaymentReturnCard,
  PaymentReturnFrame,
} from "@/components/charge/payment-return";

export const metadata: Metadata = {
  title: "Solicitud enviada",
  description:
    "El banco todavía tiene que confirmar el pago. Esta página no lo marca como recibido.",
};

export default function PaymentLinkPaidPage() {
  return (
    <PaymentReturnFrame>
      <PaymentReturnCard icon={Info} tone="info" title="Solicitud enviada">
        Espera la confirmación del comercio. Esta página no confirma el pago.
      </PaymentReturnCard>
    </PaymentReturnFrame>
  );
}
