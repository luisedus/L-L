// ─────────────────────────────────────────────────────────────────────────────
// CONFIGURACIÓN DE LA TIENDA: edita aquí los datos de L&L.
//
// Para conectar la Google Sheet:
//   Google Sheets > Archivo > Compartir > Publicar en la web > elige la pestaña > CSV
//   Copia el enlace y pégalo en la constante correspondiente.
//
// Columnas exactas de cada pestaña (primera fila de la hoja):
//   Productos: id,nombre,categoria,precio,precio_anterior,tallas,colores,imagenes,descripcion,disponible,destacado
//   Banners:   imagen,titulo,subtitulo,texto_boton,categoria_destino
//
// - tallas, colores e imagenes: valores separados por coma (ej. "CH,M,G,XG").
// - disponible y destacado: SI o NO.
// - precio_anterior: opcional; si es mayor que precio, se muestra como oferta.
// - imagenes: enlaces públicos (Cloudinary, ImgBB o Google Drive compartido).
//
// Si una constante está vacía, la página usa los datos de ejemplo de src/data/demo.json.
// ─────────────────────────────────────────────────────────────────────────────
export const PRODUCTS_CSV_URL = "";
export const BANNERS_CSV_URL = "";

export const config = {
  brand: "L&L",
  // Formato internacional para wa.me: 52 + número a 10 dígitos, sin espacios.
  whatsapp: "523349666366",
  productsCsvUrl: PRODUCTS_CSV_URL,
  bannersCsvUrl: BANNERS_CSV_URL,
  social: { instagram: "", tiktok: "", facebook: "" },
  delivery: "Entrega local en Aguascalientes. Coordinamos contigo el punto y horario de entrega.",
  shipping: "Enviamos a todo México. El costo y tiempo de envío se confirman por WhatsApp.",
  payment:
    "Aceptamos transferencia bancaria o depósito. Recibirás los datos de pago al confirmar tu pedido.",
};

// Medidas de referencia (cm). Ajústalas a las prendas reales.
export const sizeGuide = [
  { size: "CH", chest: "86–92", waist: "66–72", hip: "90–96" },
  { size: "M", chest: "93–99", waist: "73–79", hip: "97–103" },
  { size: "G", chest: "100–106", waist: "80–86", hip: "104–110" },
  { size: "XG", chest: "107–113", waist: "87–93", hip: "111–117" },
];
