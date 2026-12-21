import {
  Beer,
  CakeSlice,
  Coffee,
  Cookie,
  Croissant,
  CupSoda,
  IceCreamCone,
  Package,
  Pizza,
  Salad,
  Sandwich,
  Soup,
  Tag,
  Utensils,
  Wine,
  type LucideIcon,
} from "lucide-react";

/**
 * Excepción del PO a la SPEC G05: icono orientativo por palabra clave del
 * nombre. Las categorías son texto libre, así que lo que no coincide usa el
 * icono genérico de etiqueta.
 */
const RULES: [RegExp, LucideIcon][] = [
  [/\b(bebidas?|cafes?|tes?|infusion(es)?)\b/, Coffee],
  [/\b(jugos?|refrescos?|aguas?|sodas?|licuados?|malteadas?)\b/, CupSoda],
  [/\b(cervezas?)\b/, Beer],
  [/\b(vinos?|cocteles?|cocteleria|tragos?)\b/, Wine],
  [/\b(postres?|pasteles?|tartas?|reposteria)\b/, CakeSlice],
  [/\b(pan|panes|panaderia|bolleria)\b/, Croissant],
  [/\b(galletas?)\b/, Cookie],
  [/\b(helados?|nieves?|paletas?)\b/, IceCreamCone],
  [/\b(ensaladas?)\b/, Salad],
  [/\b(sopas?|caldos?)\b/, Soup],
  [/\b(pizzas?)\b/, Pizza],
  [/\b(sandwich(es)?|tortas?|baguettes?)\b/, Sandwich],
  [/\b(paquetes?|combos?)\b/, Package],
  [
    /\b(alimentos?|comidas?|platillos?|desayunos?|almuerzos?|cenas?)\b/,
    Utensils,
  ],
];

export function categoryIcon(name: string): LucideIcon {
  const text = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es-MX");
  return RULES.find(([pattern]) => pattern.test(text))?.[1] ?? Tag;
}
