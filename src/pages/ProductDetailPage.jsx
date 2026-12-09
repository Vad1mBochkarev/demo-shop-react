import { useEffect, useState } from "react";
import { createOrder, fetchProductById } from "../services/api";
import { formatPrice, getStockLabel } from "../utils/catalogLogic";

export default function ProductDetailPage({
  productId,
  user,
  onNotify,
  onGoToLogin,
  onBack,
}) {
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [quantityInput, setQuantityInput] = useState("1");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      setLoading(true);
      setLoadError("");

      try {
        const data = await fetchProductById(productId);
        if (active) {
          setProduct(data);
        }
      } catch (error) {
        if (active) {
          setLoadError(error.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProduct();

    return () => {
      active = false;
    };
  }, [productId]);

  const handleImageError = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = "/picture.png";
  };

  const handleQuantityChange = (event) => {
    const raw = event.target.value;
    if (!/^\d*$/.test(raw)) {
      setFormError("Введите целое положительное число.");
      return;
    }
    setFormError("");
    setQuantityInput(raw);
  };

  const handleSubmitOrder = async (event) => {
    event.preventDefault();

    if (!user || !product || submitting) {
      return;
    }

    const parsedQuantity = Number(quantityInput);
    if (!/^\d+$/.test(quantityInput) || parsedQuantity < 1) {
      setFormError("Укажите количество от 1 и выше.");
      return;
    }

    setSubmitting(true);
    setFormError("");

    try {
      const createdOrder = await createOrder(user.id, {
        productId: product.id,
        quantity: parsedQuantity,
      });

      const refreshedProduct = await fetchProductById(product.id);
      setProduct(refreshedProduct);
      setQuantityInput("1");

      onNotify({
        type: "info",
        title: "Заказ оформлен",
        message: `Заказ №${createdOrder.id} на ${parsedQuantity} шт. успешно создан.`,
      });
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="panel">
        <div className="page-bar">
          <h1>Карточка товара</h1>
          <button
            type="button"
            className="btn"
            onClick={onBack}
          >
            ← Назад
          </button>
        </div>
        <p>Загрузка...</p>
      </div>
    );
  }

  if (loadError || !product) {
    return (
      <div className="panel">
        <div className="page-bar">
          <h1>Карточка товара</h1>
          <button
            type="button"
            className="btn"
            onClick={onBack}
          >
            ← Назад
          </button>
        </div>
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
              <strong>Ошибка загрузки товара</strong>
              <div>{loadError || "Товар не найден."}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const imageSrc = product.image ? product.image : "/picture.png";
  const categoryName = product.Category?.name || "Без категории";
  const titleText = product.manufacturer
    ? `${product.manufacturer} | ${product.name}`
    : product.name;

  return (
    <div className="panel">
      <div className="page-bar">
        <h1>{titleText}</h1>
        <button
          type="button"
          className="btn"
          onClick={onBack}
        >
          ← Назад
        </button>
      </div>

      <div className="detail-grid">
        <div>
          <img
            className="detail-image"
            src={imageSrc}
            alt={product.name}
            onError={handleImageError}
          />
        </div>

        <div>
          <p>
            <strong>Категория:</strong> {categoryName}
          </p>
          {product.manufacturer && (
            <p>
              <strong>Производитель:</strong> {product.manufacturer}
            </p>
          )}
          {product.composition && (
            <p>
              <strong>Состав:</strong> {product.composition}
            </p>
          )}
          {product.sizes && (
            <p>
              <strong>Размеры в линейке:</strong> {product.sizes}
            </p>
          )}
          <p>
            <strong>Описание:</strong> {product.description}
          </p>
          <p>
            <strong>Остаток на складе:</strong> {getStockLabel(product.stock)}{" "}
            (всего {product.stock} шт.)
          </p>

          <div style={{ margin: "14px 0" }}>
            {product.discountPercent > 0 && (
              <div className="price-old">{formatPrice(product.price)}</div>
            )}
            <div className="price-current">
              {formatPrice(product.finalPrice)}{" "}
              {product.discountPercent > 0 && (
                <span className="discount-badge">
                  Скидка −{product.discountPercent}%
                </span>
              )}
            </div>
          </div>

          {user ? (
            <form onSubmit={handleSubmitOrder}>
              <div style={{ marginBottom: 12 }}>
                <label htmlFor="quantity-input">
                  <strong>Количество (от 1 до {product.stock}):</strong>
                </label>
                <input
                  id="quantity-input"
                  type="text"
                  inputMode="numeric"
                  className="input"
                  value={quantityInput}
                  onChange={handleQuantityChange}
                  disabled={submitting || product.stock <= 0}
                  placeholder="Введите количество"
                />
                {product.stock <= 0 && (
                  <div className="field-hint">Товара нет в наличии.</div>
                )}
                {formError && (
                  <div
                    className="notice notice-error"
                    role="alert"
                    style={{ marginTop: 10, marginBottom: 0 }}
                  >
                    <div className="notice-body">
                      <span
                        className="notice-icon"
                        aria-hidden="true"
                      >
                        ⛔
                      </span>
                      <div>{formError}</div>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || product.stock <= 0}
              >
                {submitting ? "Загрузка..." : "Оформить заказ"}
              </button>
            </form>
          ) : (
            <div className="notice notice-info">
              <div className="notice-body">
                <span
                  className="notice-icon"
                  aria-hidden="true"
                >
                  ℹ️
                </span>
                <div>
                  <strong>Оформление заказа доступно после входа.</strong>
                  <div>
                    Войдите в систему, чтобы указать количество и оформить
                    заказ.
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={onGoToLogin}
              >
                Войти
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
