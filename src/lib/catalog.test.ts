import { describe, expect, it } from "vitest";
import {
  NO_PHOTO,
  canAdd,
  imageUrl,
  mergeCart,
  orderMessage,
  parseBanners,
  parseProducts,
  restoreCart,
  whatsappUrl,
  type Product,
} from "./catalog";

const product: Product = {
  id: "1",
  nombre: "Playera",
  categoria: "Playeras",
  precio: 349,
  precio_anterior: 449,
  tallas: ["CH", "M"],
  colores: ["Negro"],
  imagenes: [],
  descripcion: "",
  disponible: true,
  destacado: true,
};

describe("Reglas del catálogo", () => {
  it("exige elegir una talla disponible", () => {
    expect(canAdd(product, "", 1)).toBe(false);
    expect(canAdd(product, "M", 1)).toBe(true);
  });

  it("impide agregar prendas agotadas", () => {
    expect(canAdd({ ...product, disponible: false }, "M", 1)).toBe(false);
  });

  it("convierte enlaces compartidos de Drive", () => {
    expect(imageUrl("https://drive.google.com/file/d/ABC/view")).toBe(
      "https://drive.google.com/thumbnail?id=ABC&sz=w1200",
    );
  });

  it("lee las columnas CSV y listas entrecomilladas", () => {
    const rows = parseProducts(
      'id,nombre,categoria,precio,precio_anterior,tallas,colores,imagenes,descripcion,disponible,destacado\n1,Playera,Playeras,349,449,"CH,M",Negro,https://example.com/p.jpg,Suave,NO,SI',
    );
    expect(rows[0]?.tallas).toEqual(["CH", "M"]);
    expect(rows[0]?.disponible).toBe(false);
    expect(rows[0]?.destacado).toBe(true);
    expect(rows[0]?.precio_anterior).toBe(449);
  });

  it("tolera encabezados en mayúsculas, SÍ con acento y productos sin foto ni talla", () => {
    const rows = parseProducts(
      "ID,Nombre,Categoria,Precio,Precio_anterior,Tallas,Colores,Imagenes,Descripcion,Disponible,Destacado\n9,Gorra,Accesorios,250,,,,,,Sí,no",
    );
    expect(rows[0]?.disponible).toBe(true);
    expect(rows[0]?.destacado).toBe(false);
    expect(rows[0]?.imagenes).toEqual([NO_PHOTO]);
    expect(rows[0]?.tallas).toEqual(["Única"]);
  });

  it("rechaza una hoja con columnas equivocadas", () => {
    expect(() => parseProducts("nombre,costo\nPlayera,10")).toThrow();
  });

  it("lee banners y aplica valores por defecto", () => {
    const rows = parseBanners("imagen,titulo,subtitulo,texto_boton,categoria_destino\nhttps://x/y.jpg,Hola,,,");
    expect(rows[0]?.texto_boton).toBe("Ver colección");
    expect(rows[0]?.categoria_destino).toBe("Todas");
  });

  it("genera subtotales y total MXN para WhatsApp", () => {
    const text = orderMessage([{ product, size: "M", color: "Negro", quantity: 2 }], {
      name: "Luis",
      delivery: "local",
      city: "",
      postal: "",
      comments: "",
    });
    expect(text).toContain("Cantidad 2 - $698");
    expect(text).toContain("Total: $698 MXN");
    expect(text).toContain("Entrega: Local Aguascalientes");
    expect(text).toContain("Quedo en espera de confirmación y forma de pago.");
  });

  it("incluye ciudad y código postal en envíos", () => {
    expect(
      orderMessage([], {
        name: "Luis",
        delivery: "shipping",
        city: "Guadalajara",
        postal: "44100",
        comments: "Por la tarde",
      }),
    ).toContain("Envío a Guadalajara, CP 44100");
  });

  it("usa el WhatsApp configurado y codifica el mensaje", () => {
    expect(whatsappUrl("523349666366", "Hola, L&L")).toBe(
      "https://wa.me/523349666366?text=Hola%2C%20L%26L",
    );
  });

  it("une renglones repetidos del carrito al cambiar talla", () => {
    const merged = mergeCart([
      { product, size: "M", color: "Negro", quantity: 1 },
      { product, size: "M", color: "Negro", quantity: 2 },
      { product, size: "CH", color: "Negro", quantity: 1 },
    ]);
    expect(merged).toHaveLength(2);
    expect(merged[0]?.quantity).toBe(3);
  });

  it("restaura el carrito y descarta almacenamiento dañado", () => {
    expect(
      restoreCart(JSON.stringify([{ product, size: "M", color: "Negro", quantity: 2 }]))[0]
        ?.quantity,
    ).toBe(2);
    expect(restoreCart("invalid")).toEqual([]);
  });
});
