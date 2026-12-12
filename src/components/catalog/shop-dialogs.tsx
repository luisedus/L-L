import { useState } from "react";
import {
  Minus,
  Plus,
  Ruler,
  ShoppingBag,
  MessageCircle,
  Trash2,
  ArrowRight,
  ZoomIn,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { config, sizeGuide } from "@/config";
import {
  canAdd,
  mergeCart,
  money,
  orderMessage,
  whatsappUrl,
  type Product,
  type CartItem,
  type Customer,
} from "@/lib/catalog";

const MAX_QUANTITY = 20;

export function SizeGuide({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Guía de tallas</DialogTitle>
        <DialogDescription>
          Medidas corporales de referencia en centímetros. Pueden variar por prenda.
        </DialogDescription>
        <table className="size-table">
          <thead>
            <tr>
              <th>Talla</th>
              <th>Pecho</th>
              <th>Cintura</th>
              <th>Cadera</th>
            </tr>
          </thead>
          <tbody>
            {sizeGuide.map((r) => (
              <tr key={r.size}>
                <td>{r.size}</td>
                <td>{r.chest}</td>
                <td>{r.waist}</td>
                <td>{r.hip}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm text-muted-foreground">
          ¿Entre dos tallas? Escríbenos y te ayudamos a elegir.
        </p>
      </DialogContent>
    </Dialog>
  );
}

export function ProductDetail({
  product,
  onClose,
  onAdd,
  onGuide,
}: {
  product: Product;
  onClose: () => void;
  onAdd: (p: Product, s: string, c: string, q: number) => void;
  onGuide: () => void;
}) {
  // Si solo hay una talla (ej. "Única"), se selecciona sola.
  const [size, setSize] = useState(product.tallas.length === 1 ? (product.tallas[0] ?? "") : "");
  const [color, setColor] = useState(product.colores[0] ?? "");
  const [quantity, setQuantity] = useState(1);
  const [image, setImage] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [error, setError] = useState("");
  const valid = () => {
    if (!canAdd(product, size, quantity)) {
      setError(
        product.disponible ? "Elige una talla para continuar." : "Esta prenda está agotada.",
      );
      return false;
    }
    setError("");
    return true;
  };
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="product-dialog">
        <DialogTitle className="sr-only">{product.nombre}</DialogTitle>
        <DialogDescription className="sr-only">
          Selecciona talla, color y cantidad para tu pedido.
        </DialogDescription>
        <div className="detail-gallery">
          <Button
            variant="ghost"
            className={`detail-image ${zoom ? "zoomed" : ""}`}
            onClick={() => setZoom(!zoom)}
            aria-label={zoom ? "Reducir imagen" : "Ampliar imagen"}
          >
            <img src={product.imagenes[image]} alt={product.nombre} />
            <ZoomIn className="zoom-icon" />
          </Button>
          {product.imagenes.length > 1 && (
            <div className="thumbnails">
              {product.imagenes.map((url, i) => (
                <Button
                  key={url + i}
                  variant="outline"
                  className={image === i ? "selected" : ""}
                  onClick={() => {
                    setImage(i);
                    setZoom(false);
                  }}
                  aria-label={`Foto ${i + 1}`}
                >
                  <img src={url} alt={`Vista ${i + 1}`} />
                </Button>
              ))}
            </div>
          )}
        </div>
        <div className="detail-copy">
          <span className="eyebrow">{product.categoria}</span>
          <h2>{product.nombre}</h2>
          <div className="detail-price">
            {money(product.precio)} <small>MXN</small>
            {product.precio_anterior > product.precio && (
              <del>{money(product.precio_anterior)}</del>
            )}
          </div>
          <p>{product.descripcion}</p>
          <div className="flex items-center justify-between mt-6">
            <span className="detail-label">Talla</span>
            <Button variant="link" onClick={onGuide}>
              <Ruler />
              Guía de tallas
            </Button>
          </div>
          <div className="option-row">
            {product.tallas.map((s) => (
              <Button
                key={s}
                variant={s === size ? "default" : "outline"}
                onClick={() => {
                  setSize(s);
                  setError("");
                }}
                aria-pressed={s === size}
              >
                {s}
              </Button>
            ))}
          </div>
          {product.colores.length > 0 && (
            <>
              <span className="detail-label mt-5 block">Color</span>
              <div className="option-row">
                {product.colores.map((c) => (
                  <Button
                    key={c}
                    variant={c === color ? "default" : "outline"}
                    onClick={() => setColor(c)}
                    aria-pressed={c === color}
                  >
                    {c}
                  </Button>
                ))}
              </div>
            </>
          )}
          <span className="detail-label mt-5 block">Cantidad</span>
          <div className="quantity">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              aria-label="Reducir cantidad"
            >
              <Minus />
            </Button>
            <span>{quantity}</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setQuantity(Math.min(MAX_QUANTITY, quantity + 1))}
              aria-label="Aumentar cantidad"
            >
              <Plus />
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-destructive text-sm mt-3">
              {error}
            </p>
          )}
          <Button
            className="w-full mt-5"
            size="lg"
            disabled={!product.disponible}
            onClick={() => {
              if (valid()) onAdd(product, size, color, quantity);
            }}
          >
            <ShoppingBag />
            {product.disponible ? "Agregar al carrito" : "Agotado"}
          </Button>
          <Button
            variant="outline"
            className="w-full mt-3"
            size="lg"
            disabled={!product.disponible}
            onClick={() => {
              if (valid())
                window.open(
                  whatsappUrl(
                    config.whatsapp,
                    `Hola, quiero pedir ${product.nombre} - Talla ${size}${color ? ` - Color ${color}` : ""} - Cantidad ${quantity} - Total: ${money(product.precio * quantity)} MXN.\n\nQuedo en espera de confirmación y forma de pago.`,
                  ),
                  "_blank",
                  "noopener,noreferrer",
                );
            }}
          >
            <MessageCircle />
            Pedir ahora por WhatsApp
          </Button>
          <p className="detail-note">Disponibilidad y forma de pago se confirman por WhatsApp.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function CartDrawer({
  open,
  onOpenChange,
  items,
  onChange,
  products,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  items: CartItem[];
  onChange: (items: CartItem[]) => void;
  products: Product[];
}) {
  const [customer, setCustomer] = useState<Customer>({
    name: "",
    delivery: "local",
    city: "",
    postal: "",
    comments: "",
  });
  const [error, setError] = useState("");
  const total = items.reduce((s, i) => s + i.product.precio * i.quantity, 0);
  // Al cambiar la talla se vuelven a unir renglones repetidos.
  const update = (index: number, patch: Partial<CartItem>) =>
    onChange(mergeCart(items.map((item, i) => (i === index ? { ...item, ...patch } : item))));
  const field = (key: keyof Customer, value: string) => setCustomer({ ...customer, [key]: value });
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="cart-drawer">
        <SheetTitle className="cart-title">
          Tu carrito <span>({items.reduce((s, i) => s + i.quantity, 0)})</span>
        </SheetTitle>
        <SheetDescription>Tu próximo entrenamiento empieza aquí.</SheetDescription>
        {items.length === 0 ? (
          <div className="empty-cart">
            <ShoppingBag size={48} />
            <h3>Tu carrito está esperando</h3>
            <p>Encuentra las prendas que van contigo.</p>
            <Button onClick={() => onOpenChange(false)}>
              Explorar colección <ArrowRight />
            </Button>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {items.map((item, index) => (
                <div className="cart-item" key={`${item.product.id}-${item.size}-${item.color}`}>
                  <img src={item.product.imagenes[0]} alt={item.product.nombre} />
                  <div className="grow">
                    <h3>{item.product.nombre}</h3>
                    <span className="text-sm text-muted-foreground">{item.color}</span>
                    <div className="cart-options">
                      <select
                        aria-label={`Talla de ${item.product.nombre}`}
                        value={item.size}
                        onChange={(e) => update(index, { size: e.target.value })}
                      >
                        {item.product.tallas.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                      <div className="quantity small">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            update(index, { quantity: Math.max(1, item.quantity - 1) })
                          }
                          aria-label={`Reducir ${item.product.nombre}`}
                        >
                          <Minus />
                        </Button>
                        <span>{item.quantity}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            update(index, {
                              quantity: Math.min(MAX_QUANTITY, item.quantity + 1),
                            })
                          }
                          aria-label={`Aumentar ${item.product.nombre}`}
                        >
                          <Plus />
                        </Button>
                      </div>
                    </div>
                    <strong>{money(item.product.precio * item.quantity)}</strong>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onChange(items.filter((_, i) => i !== index))}
                    aria-label={`Eliminar ${item.product.nombre}`}
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
            </div>
            <div className="subtotal">
              <span>Subtotal</span>
              <strong>{money(total)} MXN</strong>
            </div>
            <p className="text-xs text-muted-foreground">
              El envío se cotiza al confirmar tu pedido.
            </p>
            <form
              className="customer-form"
              onSubmit={(e) => {
                e.preventDefault();
                const unavailable = items.some((i) => {
                  const live = products.find((p) => p.id === i.product.id);
                  return (
                    !live || !canAdd(live, i.size, i.quantity) || live.precio !== i.product.precio
                  );
                });
                if (unavailable) {
                  setError(
                    "Una prenda cambió de precio o disponibilidad. Elimínala y selecciónala de nuevo.",
                  );
                  return;
                }
                setError("");
                window.open(
                  whatsappUrl(config.whatsapp, orderMessage(items, customer)),
                  "_blank",
                  "noopener,noreferrer",
                );
              }}
            >
              <h3>Datos de tu pedido</h3>
              <label>
                Tu nombre
                <input
                  required
                  value={customer.name}
                  onChange={(e) => field("name", e.target.value)}
                  placeholder="Nombre completo"
                  autoComplete="name"
                />
              </label>
              <label>
                Tipo de entrega
                <select
                  value={customer.delivery}
                  onChange={(e) => field("delivery", e.target.value)}
                >
                  <option value="local">Entrega local en Aguascalientes</option>
                  <option value="shipping">Envío a otra ciudad</option>
                </select>
              </label>
              {customer.delivery === "shipping" && (
                <div className="shipping-fields">
                  <label>
                    Ciudad
                    <input
                      required
                      value={customer.city}
                      onChange={(e) => field("city", e.target.value)}
                      autoComplete="address-level2"
                    />
                  </label>
                  <label>
                    Código postal
                    <input
                      required
                      pattern="[0-9]{5}"
                      title="5 dígitos"
                      maxLength={5}
                      inputMode="numeric"
                      value={customer.postal}
                      onChange={(e) => field("postal", e.target.value.replace(/\D/g, ""))}
                      autoComplete="postal-code"
                    />
                  </label>
                </div>
              )}
              <label>
                Comentarios <small>(opcional)</small>
                <textarea
                  value={customer.comments}
                  onChange={(e) => field("comments", e.target.value)}
                  placeholder="¿Algo que debamos saber?"
                  rows={2}
                />
              </label>
              {error && (
                <p className="text-destructive text-sm" role="alert">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" className="w-full">
                <MessageCircle />
                Enviar pedido por WhatsApp
              </Button>
              <p className="detail-note">
                Aún no se realiza ningún cobro. Te confirmaremos disponibilidad y datos de pago.
              </p>
            </form>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
