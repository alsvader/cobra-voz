"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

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
