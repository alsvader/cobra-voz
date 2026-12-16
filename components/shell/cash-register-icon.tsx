import { createLucideIcon } from "lucide-react";

/** Icono de Caja con las mismas propiedades y trazo que Lucide. */
export const CashRegisterIcon = createLucideIcon("CashRegister", [
  [
    "rect",
    { x: "7", y: "2", width: "10", height: "5", rx: "1", key: "display" },
  ],
  ["path", { d: "M5 7h14l2 9H3l2-9Z", key: "body" }],
  ["path", { d: "M2 16h20v5H2z", key: "drawer" }],
  ["path", { d: "M7 11h.01M11 11h.01M15 11h.01", key: "keys" }],
]);
