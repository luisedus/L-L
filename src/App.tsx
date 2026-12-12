import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  ShoppingBag,
  MessageCircle,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Truck,
  ShieldCheck,
  Ruler,
  SlidersHorizontal,
  CreditCard,
  Instagram,
  Check,
  PackageCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ProductCard } from "@/components/catalog/product-card";
import { CartDrawer, ProductDetail, SizeGuide } from "@/components/catalog/shop-dialogs";
import { config } from "@/config";
import demo from "@/data/demo.json";
import {
  parseProducts,
  parseBanners,
  restoreCart,
  canAdd,
  whatsappUrl,
  type Product,
  type Banner,
  type CartItem,
} from "@/lib/catalog";

const usesSheet = Boolean(config.productsCsvUrl || config.bannersCsvUrl);
const helpMessage = `Hola, tengo una duda sobre ${config.brand}.`;

export default function App() {
  const [products, setProducts] = useState<Product[]>(
    config.productsCsvUrl ? [] : (demo.products as Product[]),
  );
  const [banners, setBanners] = useState<Banner[]>(
    config.bannersCsvUrl ? [] : (demo.banners as Banner[]),
  );
  const [loading, setLoading] = useState(usesSheet);
  const [loadError, setLoadError] = useState(false);
  const [category, setCategory] = useState("Todas");
  const [search, setSearch] = useState("");
  const [size, setSize] = useState("Todas");
  // null = sin límite de precio. Así un precio alto en la hoja nunca queda escondido.
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [sort, setSort] = useState("featured");
  const [slide, setSlide] = useState(0);
  const [selected, setSelected] = useState<Product | null>(null);
  const [guide, setGuide] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [restored, setRestored] = useState(false);
  const [toast, setToast] = useState("");
  const newRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<number | null>(null);

  // Lee la Google Sheet (si está configurada).
  useEffect(() => {
    if (!usesSheet) return;
    let cancelled = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    async function read(url: string) {
      const r = await fetch(url, { signal: controller.signal, cache: "no-store" });
      if (!r.ok) throw new Error("No se pudo cargar la hoja");
      return r.text();
    }
    async function load() {
      try {
        const [p, b] = await Promise.all([
          config.productsCsvUrl
            ? read(config.productsCsvUrl).then(parseProducts)
            : Promise.resolve(demo.products as Product[]),
          config.bannersCsvUrl
            ? read(config.bannersCsvUrl).then(parseBanners)
            : Promise.resolve(demo.banners as Banner[]),
        ]);
        if (cancelled) return;
        setProducts(p);
        setBanners(b);
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        clearTimeout(timeout);
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  // Carrito guardado en este dispositivo.
  useEffect(() => {
    try {
      setCart(restoreCart(localStorage.getItem("ll-cart")));
    } catch {
      /* almacenamiento no disponible */
    }
    setRestored(true);
  }, []);
  useEffect(() => {
    if (!restored) return;
    try {
      localStorage.setItem("ll-cart", JSON.stringify(cart));
    } catch {
      /* almacenamiento no disponible */
    }
  }, [cart, restored]);

  // Carrusel automático.
  useEffect(() => {
    if (banners.length < 2) return;
    const timer = setInterval(() => setSlide((s) => (s + 1) % banners.length), 6500);
    return () => clearInterval(timer);
  }, [banners.length, slide]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Las categorías salen de los productos, así el dueño las controla desde la hoja.
  const categories = useMemo(
    () => ["Todas", ...new Set(products.map((p) => p.categoria).filter(Boolean))],
    [products],
  );
  const sizes = useMemo(() => [...new Set(products.flatMap((p) => p.tallas))], [products]);
  const priceCeiling = useMemo(
    () => Math.max(500, Math.ceil(Math.max(0, ...products.map((p) => p.precio)) / 50) * 50),
    [products],
  );
  const banner = banners.length ? banners[slide % banners.length] : undefined;
  const count = cart.reduce((s, i) => s + i.quantity, 0);
  const term = search.trim().toLocaleLowerCase("es");
  const filtered = products
    .filter(
      (p) =>
        (category === "Todas" || p.categoria === category) &&
        (!term ||
          p.nombre.toLocaleLowerCase("es").includes(term) ||
          p.categoria.toLocaleLowerCase("es").includes(term)) &&
        (size === "Todas" || p.tallas.includes(size)) &&
        (maxPrice === null || p.precio <= maxPrice),
    )
    .sort((a, b) =>
      sort === "low"
        ? a.precio - b.precio
        : sort === "high"
          ? b.precio - a.precio
          : Number(b.disponible) - Number(a.disponible) ||
            Number(b.destacado) - Number(a.destacado),
    );
  const hasFilters = category !== "Todas" || size !== "Todas" || maxPrice !== null || term;

  function goToCatalog() {
    document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" });
  }
  function chooseCategory(c: string) {
    setCategory(categories.includes(c) ? c : "Todas");
    goToCatalog();
  }
  function clearFilters() {
    setCategory("Todas");
    setSize("Todas");
    setMaxPrice(null);
    setSearch("");
  }
  function add(p: Product, s: string, c: string, q: number) {
    if (!canAdd(p, s, q)) return;
    setCart((current) => {
      const index = current.findIndex(
        (i) => i.product.id === p.id && i.size === s && i.color === c,
      );
      return index < 0
        ? [...current, { product: p, size: s, color: c, quantity: q }]
        : current.map((i, n) => (n === index ? { ...i, quantity: i.quantity + q } : i));
    });
    setSelected(null);
    setToast(`${p.nombre} se agregó a tu carrito`);
  }
  function move(direction: number) {
    if (!banners.length) return;
    setSlide((s) => (s + direction + banners.length) % banners.length);
  }

  return (
    <>
      <header className="site-header">
        <div className="announcement">
          <Truck size={13} />
          De Aguascalientes a todo México <span>·</span> Pedidos por WhatsApp
        </div>
        <div className="container header-main">
          <a href="/" className="brand" aria-label={`${config.brand}, inicio`}>
            {config.brand}
            <small>SPORTSWEAR</small>
          </a>
          <label className="header-search">
            <Search size={18} />
            <input
              type="search"
              aria-label="Buscar prendas"
              placeholder="Encuentra tu próxima prenda"
              value={search}
              onChange={(e) => {
                if (!search) goToCatalog();
                setSearch(e.target.value);
              }}
            />
          </label>
          <div className="header-actions">
            <a
              className="header-contact"
              href={whatsappUrl(config.whatsapp, helpMessage)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={16} />
              ¿Te ayudamos?
            </a>
            <Button
              variant="ghost"
              size="icon"
              className={`cart-button ${toast ? "cart-bump" : ""}`}
              onClick={() => setCartOpen(true)}
              aria-label={`Abrir carrito, ${count} prendas`}
            >
              <ShoppingBag size={21} />
              <span className="cart-count">{count}</span>
            </Button>
          </div>
        </div>
        <div className="container nav-row">
          <nav className="category-nav" aria-label="Categorías">
            {categories.map((c) => (
              <Button
                key={c}
                variant="ghost"
                className={category === c ? "active" : ""}
                onClick={() => chooseCategory(c)}
              >
                {c === "Todas" ? "Toda la colección" : c}
              </Button>
            ))}
          </nav>
          <Button variant="ghost" className="nav-guide" onClick={() => setGuide(true)}>
            <Ruler size={13} />
            Guía de tallas
          </Button>
        </div>
      </header>

      <main>
        {loading ? (
          <div className="hero skeleton" />
        ) : (
          banner && (
            <section
              className="hero"
              aria-roledescription="carrusel"
              aria-label="Colecciones"
              onTouchStart={(e) => {
                touchStart.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                const end = e.changedTouches[0]?.clientX;
                if (
                  touchStart.current !== null &&
                  end !== undefined &&
                  Math.abs(end - touchStart.current) > 45
                )
                  move(end < touchStart.current ? 1 : -1);
                touchStart.current = null;
              }}
            >
              <img
                key={banner.imagen + slide}
                className="hero-bg"
                src={banner.imagen}
                alt=""
                fetchPriority="high"
              />
              <div className="container hero-inner">
                <span className="eyebrow">{config.brand} · NUEVA COLECCIÓN</span>
                <h1>{banner.titulo}</h1>
                <p className="hero-copy">{banner.subtitulo}</p>
                <Button
                  className="hero-cta"
                  onClick={() => chooseCategory(banner.categoria_destino || "Todas")}
                >
                  {banner.texto_boton}
                  <ArrowUpRight size={15} />
                </Button>
              </div>
              <div className="container hero-bottom">
                <div className="hero-dots">
                  {banners.map((_, i) => (
                    <Button
                      key={i}
                      variant="ghost"
                      className={slide === i ? "active" : ""}
                      onClick={() => setSlide(i)}
                      aria-label={`Ir al banner ${i + 1}`}
                      aria-pressed={slide === i}
                    />
                  ))}
                </div>
                <div className="hero-bottom-right">
                  <span className="hero-caption">DISEÑOS PROPIOS. HECHOS PARA MOVERTE.</span>
                  {banners.length > 1 && (
                    <div className="hero-arrows">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => move(-1)}
                        aria-label="Banner anterior"
                      >
                        <ChevronLeft />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => move(1)}
                        aria-label="Banner siguiente"
                      >
                        <ChevronRight />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )
        )}

        <div className="benefits">
          <div className="container benefits-inner">
            <div className="benefit">
              <MapPin />
              Entregas en Aguascalientes
            </div>
            <div className="benefit">
              <Truck />
              Envíos a todo México
            </div>
            <div className="benefit">
              <ShieldCheck />
              Atención directa por WhatsApp
            </div>
          </div>
        </div>

        {loadError ? (
          <div className="container error-panel" role="alert">
            <p>
              No pudimos cargar la colección. Escríbenos y con gusto te compartimos las prendas
              disponibles.
            </p>
            <Button asChild>
              <a
                href={whatsappUrl(
                  config.whatsapp,
                  "Hola, quisiera conocer las prendas disponibles.",
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle />
                Escribir por WhatsApp
              </a>
            </Button>
          </div>
        ) : (
          <>
            <section className="container section">
              <div className="section-heading">
                <div>
                  <p className="section-kicker">LISTO PARA LO QUE SIGUE</p>
                  <h2>
                    Lo más nuevo<span className="text-primary">.</span>
                  </h2>
                </div>
                <div className="flex items-center gap-4">
                  <Button variant="link" className="section-link" onClick={() => chooseCategory("Todas")}>
                    Ver colección <ArrowRight size={14} />
                  </Button>
                  <div className="hidden sm:flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Prendas anteriores"
                      onClick={() => newRef.current?.scrollBy({ left: -310, behavior: "smooth" })}
                    >
                      <ChevronLeft />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Más prendas nuevas"
                      onClick={() => newRef.current?.scrollBy({ left: 310, behavior: "smooth" })}
                    >
                      <ChevronRight />
                    </Button>
                  </div>
                </div>
              </div>
              <div className="new-products" ref={newRef}>
                {loading
                  ? Array.from({ length: 4 }, (_, i) => <div className="skeleton" key={i} />)
                  : products
                      .filter((p) => p.destacado)
                      .map((p) => <ProductCard key={p.id} product={p} onSelect={setSelected} />)}
              </div>
            </section>

            <section id="catalogo" className="catalog-section">
              <div className="container section">
                <div className="section-heading">
                  <div>
                    <p className="section-kicker">TU ESTILO. TU MOVIMIENTO.</p>
                    <h2>
                      Encuentra tu próxima prenda<span className="text-primary">.</span>
                    </h2>
                  </div>
                  <SlidersHorizontal size={19} className="text-muted-foreground" />
                </div>
                <div className="filter-row">
                  <div className="filter-chips">
                    {categories.map((c) => (
                      <Button
                        key={c}
                        variant={category === c ? "default" : "outline"}
                        onClick={() => setCategory(c)}
                        aria-pressed={category === c}
                      >
                        {c}
                      </Button>
                    ))}
                  </div>
                  <select
                    className="sort-select"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    aria-label="Ordenar prendas"
                  >
                    <option value="featured">Ordenar: destacados</option>
                    <option value="low">Precio: menor a mayor</option>
                    <option value="high">Precio: mayor a menor</option>
                  </select>
                </div>
                <div className="filter-details">
                  <label>
                    Talla
                    <select value={size} onChange={(e) => setSize(e.target.value)}>
                      {["Todas", ...sizes].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Precio hasta ${maxPrice ?? priceCeiling}
                    <input
                      type="range"
                      min="0"
                      max={priceCeiling}
                      step="50"
                      value={maxPrice ?? priceCeiling}
                      onChange={(e) => {
                        const value = Number(e.target.value);
                        setMaxPrice(value >= priceCeiling ? null : value);
                      }}
                      aria-label="Precio máximo"
                    />
                  </label>
                  {hasFilters && (
                    <Button variant="link" size="sm" onClick={clearFilters}>
                      Limpiar filtros
                    </Button>
                  )}
                  <span className="result-count">
                    {filtered.length} {filtered.length === 1 ? "prenda" : "prendas"}
                  </span>
                </div>
                <div className="product-grid">
                  {loading
                    ? Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton" />)
                    : filtered.map((p) => (
                        <ProductCard key={p.id} product={p} onSelect={setSelected} />
                      ))}
                </div>
                {!loading && !filtered.length && (
                  <div className="no-results">
                    <p>No encontramos prendas con estos filtros.</p>
                    <Button variant="outline" onClick={clearFilters}>
                      Ver todas las prendas
                    </Button>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        <section id="como-comprar" className="how-section">
          <div className="container section">
            <div className="section-heading">
              <div>
                <p className="section-kicker">ASÍ DE SENCILLO</p>
                <h2>De tu carrito a tu próximo entrenamiento.</h2>
              </div>
            </div>
            <div className="how-grid">
              <div className="how-step">
                <ShoppingBag className="step-icon" />
                <span className="step-number">01</span>
                <h3>Elige tus prendas</h3>
                <p>Encuentra tus favoritas, selecciona tu talla y agrégalas al carrito.</p>
              </div>
              <div className="how-step">
                <MessageCircle className="step-icon" />
                <span className="step-number">02</span>
                <h3>Envía tu pedido por WhatsApp</h3>
                <p>Comparte tu pedido y tus datos de entrega directamente con nosotros.</p>
              </div>
              <div className="how-step">
                <PackageCheck className="step-icon" />
                <span className="step-number">03</span>
                <h3>Recibe confirmación y paga</h3>
                <p>Confirmamos disponibilidad y te enviamos los datos de pago. ¡Listo!</p>
              </div>
            </div>
          </div>
        </section>

        <section className="container section info-grid">
          <div className="info-item">
            <MapPin />
            <div>
              <h3>Cerca de ti</h3>
              <p>{config.delivery}</p>
            </div>
          </div>
          <div className="info-item">
            <Truck />
            <div>
              <h3>Sin fronteras, dentro de México</h3>
              <p>{config.shipping}</p>
            </div>
          </div>
          <div className="info-item">
            <CreditCard />
            <div>
              <h3>Pago al confirmar</h3>
              <p>{config.payment}</p>
            </div>
          </div>
        </section>
      </main>

      <footer>
        <div className="container">
          <div className="footer-main">
            <div>
              <a href="/" className="brand">
                {config.brand}
                <small>SPORTSWEAR</small>
              </a>
              <p className="footer-tagline">Diseño propio. Movimiento auténtico.</p>
            </div>
            <div className="footer-links">
              {config.social.instagram && (
                <a
                  href={config.social.instagram}
                  aria-label="Instagram"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Instagram size={19} />
                </a>
              )}
              {config.social.tiktok && (
                <a href={config.social.tiktok} target="_blank" rel="noopener noreferrer">
                  TikTok
                </a>
              )}
              {config.social.facebook && (
                <a href={config.social.facebook} target="_blank" rel="noopener noreferrer">
                  Facebook
                </a>
              )}
              <a
                href={whatsappUrl(config.whatsapp, helpMessage)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`WhatsApp de ${config.brand}`}
              >
                <MessageCircle size={20} />
              </a>
              <Button variant="link" onClick={() => setGuide(true)} className="section-link">
                Guía de tallas
              </Button>
            </div>
          </div>
          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} {config.brand}. Todos los derechos reservados. ·
              Aguascalientes, México.
            </span>
            <Button variant="link" onClick={() => setPrivacy(true)}>
              Aviso de privacidad
            </Button>
          </div>
        </div>
      </footer>

      <a
        className="whatsapp-floating"
        aria-label="Dudas por WhatsApp"
        title="Escríbenos por WhatsApp"
        href={whatsappUrl(config.whatsapp, helpMessage)}
        target="_blank"
        rel="noopener noreferrer"
      >
        <MessageCircle />
      </a>

      {selected && (
        <ProductDetail
          key={selected.id}
          product={selected}
          onClose={() => setSelected(null)}
          onAdd={add}
          onGuide={() => setGuide(true)}
        />
      )}
      <SizeGuide open={guide} onOpenChange={setGuide} />
      <CartDrawer
        open={cartOpen}
        onOpenChange={setCartOpen}
        items={cart}
        onChange={setCart}
        products={products}
      />
      <Dialog open={privacy} onOpenChange={setPrivacy}>
        <DialogContent>
          <DialogTitle>Aviso de privacidad</DialogTitle>
          <DialogDescription>
            {config.brand} utiliza tu nombre, datos de entrega y comentarios exclusivamente para
            atender y coordinar tu pedido por WhatsApp.
          </DialogDescription>
          <p className="text-sm text-muted-foreground">
            Este sitio guarda tu carrito únicamente en este dispositivo. No solicita cuentas ni
            datos bancarios. Al enviar tu pedido, compartes tus datos a través de WhatsApp, sujeto a
            sus políticas de privacidad. Para solicitar la actualización o eliminación de los datos
            que hayas compartido con {config.brand}, escríbenos por WhatsApp.
          </p>
        </DialogContent>
      </Dialog>
      {toast && (
        <div className="toast-message" role="status">
          <Check size={14} className="inline mr-2 text-primary" />
          {toast}
        </div>
      )}
    </>
  );
}
