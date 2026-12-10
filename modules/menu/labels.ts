export type CatalogKind = "menu" | "catalog";

export type CatalogLabels = {
  publish: string;
  noun: string;
  board: string;
  confirmed: string;
  preparing: string;
  ready: string;
  delivered: string;
};

/** Textos de gastronomía o de comercio general. El dato no cambia. */
export function catalogLabels(kind: CatalogKind): CatalogLabels {
  if (kind === "catalog") {
    return {
      publish: "Publicar catálogo digital",
      noun: "Catálogo",
      board: "Pedidos",
      confirmed: "Recibidos",
      preparing: "En surtido",
      ready: "Listos para recoger",
      delivered: "Entregados",
    };
  }
  return {
    publish: "Publicar menú digital",
    noun: "Menú",
    board: "Comandas",
    confirmed: "Confirmadas",
    preparing: "En preparación",
    ready: "Listas para entregar",
    delivered: "Entregadas",
  };
}
