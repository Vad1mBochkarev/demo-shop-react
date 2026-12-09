import { useEffect, useState } from "react";
import ProductCard from "../components/ProductCard";
import { fetchCategories, fetchProducts } from "../services/api";

export default function CatalogPage({
  catalogTitle,
  user,
  search,
  onSearchChange,
  categoryId,
  onCategoryChange,
  sortBy,
  onSortChange,
  onSelectProduct,
}) {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      try {
        const data = await fetchCategories();
        if (active) {
          setCategories(data);
        }
      } catch (error) {
        if (active) {
          setErrorMessage(error.message);
        }
      }
    }

    loadCategories();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      setLoading(true);
      setErrorMessage("");

      try {
        const params = user
          ? { search, categoryId, sort: sortBy }
          : {};
        const data = await fetchProducts(params);
        if (active) {
          setProducts(data);
        }
      } catch (error) {
        if (active) {
          setErrorMessage(error.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      active = false;
    };
  }, [user, search, categoryId, sortBy]);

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

      {errorMessage && (
        <div
          className="notice notice-error"
          role="alert"
        >
          <div className="notice-body">
            <span
              className="notice-icon"
              aria-hidden="true"
            >
              ⛔
            </span>
            <div>
              <strong>Ошибка загрузки каталога</strong>
              <div>{errorMessage}</div>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="panel">Загрузка...</div>
      ) : products.length === 0 ? (
        <div className="panel">По заданным условиям товары не найдены.</div>
      ) : (
        <div className="catalog-list">
          {products.map((product) => (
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
