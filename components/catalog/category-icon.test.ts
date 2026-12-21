import {
  CakeSlice,
  Coffee,
  Croissant,
  Package,
  Tag,
  Utensils,
} from "lucide-react";
import { describe, expect, it } from "vitest";
import { categoryIcon } from "./category-icon";

describe("icono de categoría", () => {
  it("elige el icono por palabra clave, sin importar acentos ni mayúsculas", () => {
    expect(categoryIcon("Bebidas")).toBe(Coffee);
    expect(categoryIcon("CAFÉ")).toBe(Coffee);
    expect(categoryIcon("Alimentos")).toBe(Utensils);
    expect(categoryIcon("Postres")).toBe(CakeSlice);
    expect(categoryIcon("Pan dulce")).toBe(Croissant);
    expect(categoryIcon("Paquetes")).toBe(Package);
  });

  it("usa el icono genérico si no reconoce la categoría", () => {
    expect(categoryIcon("Temporada")).toBe(Tag);
    expect(categoryIcon("Especiales de la casa")).toBe(Tag);
  });
});
