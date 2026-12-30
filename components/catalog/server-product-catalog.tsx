"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import { useRouter } from "next/navigation";
import { ProductCatalog } from "./product-catalog";
import { ROUTES } from "@/lib/routes";

/** Los controles responden al instante y la consulta se repite en el servidor. */
export function ServerProductCatalog(
  props: Omit<ComponentProps<typeof ProductCatalog>, "onFiltersChange">,
) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  return (
    <ProductCatalog
      {...props}
      onFiltersChange={({ query, category, stock }) => {
        if (timer.current) clearTimeout(timer.current);
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (category) params.set("categoria", category);
        if (stock !== "todos") params.set("existencias", stock);
        timer.current = setTimeout(
          () =>
            router.replace(
              `${ROUTES.products}${params.size ? `?${params}` : ""}`,
              { scroll: false },
            ),
          250,
        );
      }}
    />
  );
}
