import { useState } from "react";
import { enrichProduct, formatPrice } from "../utils/catalogLogic";

export default function ProductDetailPage({
  product,
  categories,
  orders,
  user,
  users,
  targetClient,
  onSelectTargetClient,
  draftItems,
  onAddDraftItem,
  onRemoveDraftItem,
  onConfirmOrder,
  onCancelOrder,
  onGoToLogin,
  onBack,
}) {
  const firstAvailableVariant = product
    ? product.variants.find((variant) => variant.quantity > 0)
    : null;

  const [selectedVariantId, setSelectedVariantId] = useState(
    firstAvailableVariant ? firstAvailableVariant.id : null
  );
  const [quantityInput, setQuantityInput] = useState("1");
  const [fieldError, setFieldError] = useState("");

  if (!product) {
    return (
      <div className="panel">
        <div className="page-bar">
          <h1>Товар не найден</h1>
          <button
            type="button"
            className="btn"
            onClick={onBack}
          >
            ← Назад
          </button>
        </div>
        <p>Выбранный товар отсутствует в каталоге.</p>
      </div>
    );
  }

  const enriched = enrichProduct(product, categories, orders);
  const imageSrc = enriched.image ? enriched.image : "/picture.png";

  const selectedVariant =
    enriched.variants.find((variant) => variant.id === selectedVariantId) ||
    null;

  const inDraftForVariant = selectedVariant
    ? draftItems
        .filter((item) => item.variant_id === selectedVariant.id)
        .reduce((sum, item) => sum + item.quantity, 0)
    : 0;

  const availableToAdd = selectedVariant
    ? Math.max(0, selectedVariant.quantity - inDraftForVariant)
    : 0;

  const canChooseClient =
    user !== null &&
    (user.role_code === "manager" || user.role_code === "admin");

  const draftTotal = draftItems.reduce((sum, item) => {
    return sum + item.unit_price * item.quantity;
  }, 0);

  const handleImageError = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = "/picture.png";
  };

  const handleSelectVariant = (variantId) => {
    setSelectedVariantId(variantId);
    setQuantityInput("1");
    setFieldError("");
  };

  const handleQuantityChange = (event) => {
    const raw = event.target.value;

    if (!/^\d*$/.test(raw)) {
      setFieldError("Введите целое положительное число без букв и знаков.");
      return;
    }

    if (raw !== "" && Number(raw) <= 0) {
      setFieldError("Количество должно быть больше нуля.");
      setQuantityInput(raw);
      return;
    }

    if (selectedVariant && raw !== "" && Number(raw) > availableToAdd) {
      setFieldError(`Доступно к заказу не более ${availableToAdd} шт.`);
      return;
    }

    setFieldError("");
    setQuantityInput(raw);
  };

  const handleAddToDraft = (event) => {
    event.preventDefault();

    if (!selectedVariant) {
      setFieldError("Выберите доступный размер.");
      return;
    }

    const parsedQuantity = Number(quantityInput);

    if (!/^\d+$/.test(quantityInput) || parsedQuantity <= 0) {
      setFieldError("Введите целое положительное число больше нуля.");
      return;
    }

    if (parsedQuantity > availableToAdd) {
      setFieldError(
        availableToAdd === 0
          ? "Весь доступный остаток этого размера уже в черновике заказа."
          : `Доступно к заказу не более ${availableToAdd} шт.`
      );
      return;
    }

    onAddDraftItem({
      variant_id: selectedVariant.id,
      product_id: enriched.id,
      product_name: enriched.name,
      manufacturer_name: enriched.manufacturer_name,
      size: selectedVariant.size,
      quantity: parsedQuantity,
      unit_price: enriched.discountedPrice,
    });

    setFieldError("");
    setQuantityInput("1");
  };

  return (
    <div>
      <div className="panel">
        <div className="page-bar">
          <h1>
            {enriched.manufacturer_name} | {enriched.name}
          </h1>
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
              alt={enriched.name}
              onError={handleImageError}
            />
          </div>

          <div>
            <p>
              <strong>Категория:</strong> {enriched.categoryName}
            </p>
            <p>
              <strong>Производитель:</strong> {enriched.manufacturer_name}
            </p>
            <p>
              <strong>Состав:</strong> {enriched.composition}
            </p>
            <p>
              <strong>Описание:</strong> {enriched.description}
            </p>
            <p>
              <strong>Остаток на складе:</strong> {enriched.stockLabel} (всего{" "}
              {enriched.totalStock} шт.)
            </p>

            <div style={{ margin: "14px 0" }}>
              {enriched.discountPercent > 0 && (
                <div className="price-old">
                  {formatPrice(enriched.base_price)}
                </div>
              )}
              <div className="price-current">
                {formatPrice(enriched.discountedPrice)}{" "}
                {enriched.discountPercent > 0 && (
                  <span className="discount-badge">
                    Скидка −{enriched.discountPercent}%
                  </span>
                )}
              </div>
            </div>

            <div>
              <strong>Доступные размеры:</strong>
              <div className="size-buttons">
                {enriched.variants.map((variant) => {
                  const isDisabled = variant.quantity <= 0;
                  const isActive = variant.id === selectedVariantId;
                  const btnClass = isActive ? "size-btn active" : "size-btn";

                  return (
                    <button
                      key={variant.id}
                      type="button"
                      className={btnClass}
                      disabled={isDisabled}
                      onClick={() => handleSelectVariant(variant.id)}
                    >
                      {variant.size} ({variant.quantity} шт.)
                    </button>
                  );
                })}
              </div>
            </div>

            {user ? (
              <form onSubmit={handleAddToDraft}>
                {canChooseClient && (
                  <div style={{ marginBottom: 12 }}>
                    <label htmlFor="detail-client-select">
                      <strong>Клиент заказа:</strong>
                    </label>
                    <select
                      id="detail-client-select"
                      className="select"
                      value={targetClient ? String(targetClient.id) : ""}
                      onChange={(event) => {
                        const found = users.find(
                          (u) => String(u.id) === event.target.value
                        );
                        if (found) {
                          onSelectTargetClient(found);
                        }
                      }}
                    >
                      {users.map((item) => (
                        <option
                          key={item.id}
                          value={String(item.id)}
                        >
                          {item.full_name} ({item.role_name})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div style={{ marginBottom: 12 }}>
                  <label htmlFor="quantity-input">
                    <strong>Количество (пар):</strong>
                  </label>
                  <input
                    id="quantity-input"
                    type="text"
                    inputMode="numeric"
                    className="input"
                    value={quantityInput}
                    onChange={handleQuantityChange}
                    disabled={!selectedVariant || availableToAdd === 0}
                    placeholder="Введите количество"
                  />
                  {selectedVariant && (
                    <div className="field-hint">
                      Выбран размер {selectedVariant.size}: на складе{" "}
                      {selectedVariant.quantity} шт., доступно к добавлению{" "}
                      {availableToAdd} шт.
                    </div>
                  )}
                  {fieldError && (
                    <div
                      className="field-hint"
                      style={{ color: "var(--danger)", fontWeight: 600 }}
                    >
                      {fieldError}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!selectedVariant || availableToAdd === 0}
                >
                  Добавить в черновик заказа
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
                      Войдите в систему, чтобы выбрать количество и оформить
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

      {user && draftItems.length > 0 && (
        <div className="panel">
          <div className="page-bar">
            <h2>Черновик заказа</h2>
            <strong>Итого: {formatPrice(draftTotal)}</strong>
          </div>

          <table className="table">
            <thead>
              <tr>
                <th>Товар</th>
                <th>Размер</th>
                <th>Кол-во</th>
                <th>Цена</th>
                <th>Сумма</th>
                <th>Действие</th>
              </tr>
            </thead>
            <tbody>
              {draftItems.map((item) => (
                <tr key={item.variant_id}>
                  <td>
                    {item.manufacturer_name} | {item.product_name}
                  </td>
                  <td>{item.size}</td>
                  <td>{item.quantity}</td>
                  <td>{formatPrice(item.unit_price)}</td>
                  <td>{formatPrice(item.unit_price * item.quantity)}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => onRemoveDraftItem(item.variant_id)}
                    >
                      Убрать
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div
            className="header-actions"
            style={{ marginTop: 14, justifyContent: "flex-end" }}
          >
            <button
              type="button"
              className="btn btn-danger"
              onClick={onCancelOrder}
            >
              Отказаться от заказа
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onConfirmOrder}
            >
              Подтвердить заказ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
