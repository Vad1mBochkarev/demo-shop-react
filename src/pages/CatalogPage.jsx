import ProductCard from "../components/ProductCard";
import {
  enrichProduct,
  filterAndSortProducts,
  formatPrice,
} from "../utils/catalogLogic";

export default function CatalogPage({
  catalogTitle,
  user,
  products,
  categories,
  orders,
  search,
  onSearchChange,
  categoryId,
  onCategoryChange,
  sortBy,
  onSortChange,
  draftItems,
  onConfirmOrder,
  onCancelOrder,
  onSelectProduct,
}) {
  const enrichedProducts = products.map((product) =>
    enrichProduct(product, categories, orders)
  );

  const visibleProducts = user
    ? filterAndSortProducts(enrichedProducts, {
        search,
        categoryId,
        sortBy,
      })
    : enrichedProducts;

  const draftTotal = draftItems.reduce((sum, item) => {
    return sum + item.unit_price * item.quantity;
  }, 0);

  return (
    <div>
      <div className="page-bar">
        <h1>{catalogTitle}</h1>
      </div>

      {user && (
        <div className="filters-bar">
          <input
            type="text"
            className="input"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Поиск по названию и описанию..."
          />

          <select
            className="select"
            value={categoryId}
            onChange={(event) => onCategoryChange(event.target.value)}
          >
            <option value="all">Все категории</option>
            {categories.map((category) => (
              <option
                key={category.id}
                value={String(category.id)}
              >
                {category.name}
              </option>
            ))}
          </select>

          <select
            className="select"
            value={sortBy}
            onChange={(event) => onSortChange(event.target.value)}
          >
            <option value="">Без сортировки</option>
            <option value="price_asc">Цена: по возрастанию</option>
            <option value="price_desc">Цена: по убыванию</option>
          </select>
        </div>
      )}

      {user && draftItems.length > 0 && (
        <div className="panel">
          <div className="page-bar">
            <strong>
              Черновик заказа: позиций — {draftItems.length}, сумма —{" "}
              {formatPrice(draftTotal)}
            </strong>
            <div className="header-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={onConfirmOrder}
              >
                Подтвердить заказ
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={onCancelOrder}
              >
                Отказаться от заказа
              </button>
            </div>
          </div>
        </div>
      )}

      {visibleProducts.length === 0 ? (
        <div className="panel">
          По заданным условиям товары не найдены.
        </div>
      ) : (
        <div className="catalog-list">
          {visibleProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelect={onSelectProduct}
            />
          ))}
        </div>
      )}
    </div>
  );
}
