"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { TrackedOrder } from "@/modules/menu/tracking";

export function shouldPollOrder(
  order: Pick<TrackedOrder, "paymentStatus" | "catalogKind" | "fulfillment">,
): boolean {
  return (
    order.paymentStatus === "created" ||
    order.paymentStatus === "waiting_payment" ||
    order.paymentStatus === "qr_uncertain" ||
    (order.paymentStatus === "paid" &&
      order.catalogKind === "menu" &&
      order.fulfillment !== "delivered")
  );
}

/** Consulta el estado del servidor. Cerrar Pey no es la confirmación. */
export function OrderPoll({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => router.refresh(), 4000);
    return () => window.clearInterval(timer);
  }, [active, router]);
  return null;
}
