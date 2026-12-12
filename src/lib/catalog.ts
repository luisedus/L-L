import Papa from "papaparse";

export interface Product {
  id: string;
  nombre: string;
  categoria: string;
  precio: number;
  precio_anterior: number;
  tallas: string[];
  colores: string[];
  imagenes: string[];
  descripcion: string;
  disponible: boolean;
  destacado: boolean;
}

export interface Banner {
  imagen: string;
  titulo: string;
  subtitulo: string;
  texto_boton: string;
  categoria_destino: string;
}

export interface CartItem {
  product: Product;
  size: string;
  color: string;
  quantity: number;
}

export interface Customer {
  name: string;
  delivery: string;
  city: string;
  postal: string;
  comments: string;
}

/** Imagen que se muestra si un producto de la hoja no tiene foto. */
export const NO_PHOTO = "/demo/sin-foto.svg";

export const money =(value: number) =>
  new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(value);

/** Convierte enlaces compartidos de Google Drive en enlaces que sí se muestran como imagen. */
export function imageUrl(url: string) {
  const id = url.match(/drive\.google\.com\/file\/d\/([^/]+)/)?.[1];
  return id ? `https://drive.google.com/thumbnail?id=${id}&sz=w1200` : url.trim();
}

const list = (value = "") =>
  value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

const yes = (value?: string) =>
  ["SI", "SÍ", "YES", "TRUE", "1"].includes((value ?? "").trim().toUpperCase());

export function parseProducts(csv: string): Product[] {
  const parsed = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim().replace(/^﻿/, "").toLowerCase(),
  });
  if (!parsed.meta.fields?.includes("id") || !parsed.meta.fields.includes("precio"))
    throw new Error("La hoja de productos no tiene las columnas esperadas.");
  return parsed.data
    .filter(
      (r) =>
        r["id"] &&
        r["nombre"] &&
        Number.isFinite(Number(r["precio"])) &&
        Number(r["precio"]) >= 0,
    )
    .map((r) => ({
      id: (r["id"] ?? "").trim(),
      nombre: (r["nombre"] ?? "").trim(),
      categoria: (r["categoria"] ?? "").trim(),
      precio: Number(r["precio"]),
      precio_anterior: Number(r["precio_anterior"]) || 0,
      tallas: list(r["tallas"]).length ? list(r["tallas"]) : ["Única"],
      colores: list(r["colores"]),
      imagenes: list(r["imagenes"]).length
        ? list(r["imagenes"]).map(imageUrl)
        : [NO_PHOTO],
      descripcion: r["descripcion"] ?? "",
      disponible: yes(r["disponible"]),
      destacado: yes(r["destacado"]),
    }));
}

export function parseBanners(csv: string): Banner[] {
  const parsed = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim().replace(/^﻿/, "").toLowerCase(),
  });
  if (!parsed.meta.fields?.includes("imagen"))
    throw new Error("La hoja de banners no tiene las columnas esperadas.");
  return parsed.data
    .filter((r) => r["imagen"])
    .map((r) => ({
      imagen: imageUrl(r["imagen"] ?? ""),
      titulo: r["titulo"] ?? "",
      subtitulo: r["subtitulo"] ?? "",
      texto_boton: r["texto_boton"] || "Ver colección",
      categoria_destino: r["categoria_destino"] || "Todas",
    }));
}

export function canAdd(product: Product, size: string, quantity: number) {
  return (
    product.disponible &&
    product.tallas.includes(size) &&
    Number.isInteger(quantity) &&
    quantity > 0
  );
}

export function orderMessage(items: CartItem[], customer: Customer) {
  const lines = items.map(
    (item, i) =>
      `${i + 1}. ${item.product.nombre} - Talla ${item.size}${item.color ? ` - Color ${item.color}` : ""} - Cantidad ${item.quantity} - ${money(item.product.precio * item.quantity)}`,
  );
  const total = items.reduce((sum, item) => sum + item.product.precio * item.quantity, 0);
  return `Hola, quiero hacer este pedido:\n\n${lines.join("\n")}\n\nTotal: ${money(total)} MXN\nNombre: ${customer.name}\nEntrega: ${customer.delivery === "local" ? "Local Aguascalientes" : `Envío a ${customer.city}, CP ${customer.postal}`}\nComentarios: ${customer.comments || "Sin comentarios"}\n\nQuedo en espera de confirmación y forma de pago.`;
}

export function whatsappUrl(number: string, text: string) {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

/** Une renglones repetidos (mismo producto, talla y color) sumando cantidades. */
export function mergeCart(items: CartItem[]): CartItem[] {
  const merged: CartItem[] = [];
  for (const item of items) {
    const existing = merged.find(
      (m) => m.product.id === item.product.id && m.size === item.size && m.color === item.color,
    );
    if (existing) existing.quantity += item.quantity;
    else merged.push({ ...item });
  }
  return merged;
}

export function restoreCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is CartItem =>
      Boolean(
        item &&
          typeof item === "object" &&
          typeof item.product?.id === "string" &&
          Array.isArray(item.product?.tallas) &&
          Array.isArray(item.product?.imagenes) &&
          Number.isFinite(item.product?.precio) &&
          item.product.precio >= 0 &&
          typeof item.size === "string" &&
          typeof item.color === "string" &&
          canAdd(item.product, item.size, item.quantity),
      ),
    );
  } catch {
    return [];
  }
}
