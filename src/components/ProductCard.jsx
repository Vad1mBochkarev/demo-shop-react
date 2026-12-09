import {
  formatPrice,
  getStockLabel,
  isLowStock,
} from "../utils/catalogLogic";

export default function ProductCard({ product, onSelect }) {
  const imageSrc = product.image ? product.image : "/picture.png";
  const lowStock = isLowStock(product.stock);
  const cardClass = lowStock ? "product-card low-stock" : "product-card";
  const categoryName = product.Category?.name || "Без категории";
  const titleText = product.manufacturer
    ? `${product.manufacturer} | ${product.name}`
    : product.name;

  const handleImageError = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = "/picture.png";
  };

  return (
    <article
      className={cardClass}
      onClick={() => onSelect(product.id)}
    >
      <img
        className="product-thumb"
        src={imageSrc}
        alt={product.name}
        onError={handleImageError}
      />

      <div>
        <h3 className="product-title">{titleText}</h3>
        <div className="product-meta">
          <span>Категория: {categoryName}</span>
          <span>
            Количество: {getStockLabel(product.stock)} (всего {product.stock})
          </span>
          {product.composition ? (
            <span>Состав: {product.composition}</span>
          ) : (
            <span>Описание: {product.description}</span>
          )}
        </div>
      </div>

      <div className="product-price-col">
        {product.discountPercent > 0 && (
          <span className="price-old">{formatPrice(product.price)}</span>
        )}
        <span className="price-current">
          {formatPrice(product.finalPrice)}
        </span>
        {product.discountPercent > 0 ? (
          <span className="discount-badge">
            Скидка −{product.discountPercent}%
          </span>
        ) : (
          <span className="field-hint">Без скидки</span>
        )}
      </div>
    </article>
  );
}
