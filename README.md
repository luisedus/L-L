# L&L · Catálogo de ropa deportiva

Catálogo web de L&L (Aguascalientes). El cliente elige prendas, las agrega al carrito y envía su pedido por WhatsApp; el dueño confirma disponibilidad y manda los datos de pago. No hay pagos en línea ni base de datos: es un sitio estático.

Hecho con React, Vite, TypeScript y Tailwind CSS. Diseño original generado en Lovable y terminado a mano.

## Funciones

- Carrusel principal con banners editables, deslizable en celular.
- Sección "Lo más nuevo" con los productos destacados.
- Catálogo con filtros por categoría, talla y precio, buscador y orden.
- Vista de detalle con galería, zoom, talla, color y cantidad.
- Carrito que se guarda en el dispositivo, con formulario de entrega (local o envío).
- Pedido por WhatsApp con el mensaje armado: prendas, tallas, cantidades, total y datos de entrega.
- Guía de tallas, sección "Cómo comprar" y aviso de privacidad.
- Productos y banners editables desde una Google Sheet.

## Desarrollo

```bash
npm install
npm run dev      # servidor local en http://localhost:5173
npm test         # pruebas de las reglas del catálogo
npm run build    # genera la carpeta dist/ para publicar
```

## Cómo edita el dueño los productos (Google Sheets)

1. Crea una Google Sheet con dos pestañas: **Productos** y **Banners**.
2. En la primera fila escribe exactamente estas columnas:
   - **Productos:** `id, nombre, categoria, precio, precio_anterior, tallas, colores, imagenes, descripcion, disponible, destacado`
   - **Banners:** `imagen, titulo, subtitulo, texto_boton, categoria_destino`
3. Reglas:
   - `tallas`, `colores` e `imagenes`: varios valores separados por coma (`CH,M,G,XG`).
   - `disponible` y `destacado`: `SI` o `NO`.
   - `precio_anterior` es opcional; si es mayor que `precio`, la prenda sale como oferta.
   - `imagenes`: enlaces públicos. Sirven Cloudinary, ImgBB o enlaces compartidos de Google Drive (se convierten solos).
   - Las categorías del menú salen de la columna `categoria`.
4. **Archivo → Compartir → Publicar en la web**, elige la pestaña, formato **CSV**, y copia el enlace. Haz lo mismo con la otra pestaña.
5. Pega los dos enlaces en `src/config.ts` (`PRODUCTS_CSV_URL` y `BANNERS_CSV_URL`) y vuelve a publicar.

Google tarda unos minutos en reflejar los cambios de la hoja publicada.

Mientras los enlaces estén vacíos, la página muestra los productos de ejemplo de `src/data/demo.json` con imágenes provisionales.

## Otros datos editables

En `src/config.ts`: número de WhatsApp (formato `52` + 10 dígitos), redes sociales, textos de entrega, envío y pago, y la guía de tallas.

## Publicar gratis

**Vercel o Netlify:** importa este repo, deja la configuración que detectan para Vite (comando `npm run build`, carpeta `dist`) y publica. Cada cambio que se suba a `main` se publica solo.
