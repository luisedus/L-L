import { Plus, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { money, type Product } from "@/lib/catalog";

export function ProductCard({
  product,
  onSelect,
}: {
  product: Product;
  onSelect: (product: Product) => void;
}) {
  return (
    <article className="product-card group">
      <div className="product-photo">
        <Button
          variant="ghost"
          className="photo-button"
          onClick={() => onSelect(product)}
          aria-label={`Ver ${product.nombre}`}
        >
          <img src={product.imagenes[0]} alt={product.nombre} loading="lazy" />
          {product.imagenes[1] && (
            <img
              className="second-photo"
              src={product.imagenes[1]}
              alt={`${product.nombre}, otra vista`}
              loading="lazy"
            />
          )}
        </Button>
        {!product.disponible ? (
          <span className="product-badge sold">Agotado</span>
        ) : product.precio_anterior > product.precio ? (
          <span className="product-badge">Oferta</span>
        ) : product.destacado ? (
          <span className="product-badge new">Nuevo</span>
        ) : null}
        <ArrowUpRight className="photo-arrow" size={18} />
      </div>
      <div className="product-info">
        <span className="product-category">{product.categoria}</span>
        <h3>
          <Button variant="link" onClick={() => onSelect(product)}>
            {product.nombre}
          </Button>
        </h3>
        <div className="price-row">
          <span>
            {money(product.precio)} <small>MXN</small>
          </span>
          {product.precio_anterior > product.precio && <del>{money(product.precio_anterior)}</del>}
          <Button
            variant="ghost"
            size="icon"
            disabled={!product.disponible}
            onClick={() => onSelect(product)}
            title={product.disponible ? "Agregar" : "Agotado"}
            aria-label={`Agregar ${product.nombre}`}
          >
            <Plus size={19} />
          </Button>
        </div>
      </div>
    </article>
  );
}
