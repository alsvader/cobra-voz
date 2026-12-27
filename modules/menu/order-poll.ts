import type { TrackedOrder } from "./tracking";

export function shouldPollOrder(
  order: Pick<
    TrackedOrder,
    | "paymentStatus"
    | "catalogKind"
    | "fulfillment"
    | "paymentMethod"
    | "cancelledAt"
  >,
): boolean {
  if (order.cancelledAt) return false;
  if (order.paymentMethod && order.paymentMethod !== "codi")
    return order.paymentStatus !== "paid" || order.fulfillment !== "delivered";
  return (
    order.paymentStatus === "created" ||
    order.paymentStatus === "waiting_payment" ||
    order.paymentStatus === "qr_uncertain" ||
    (order.paymentStatus === "paid" &&
      order.catalogKind === "menu" &&
      order.fulfillment !== "delivered")
  );
}
