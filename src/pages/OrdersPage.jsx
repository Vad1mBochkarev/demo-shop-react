import { useState } from "react";
import {
  calculateOrderTotal,
  enrichProduct,
  formatPrice,
} from "../utils/catalogLogic";

export default function OrdersPage({
  user,
  users,
  products,
  categories,
  orders,
  targetClient,
  onSelectTargetClient,
  draftItems,
  onRemoveDraftItem,
  onConfirmOrder,
  onCancelOrder,
  onOpenProductForOrder,
  onDeleteOrder,
  onUpdateOrderDate,
  onDeleteOrderItem,
  onBack,
}) {
  const [productQuery, setProductQuery] = useState("");
  const [dateDrafts, setDateDrafts] = useState({});
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState(null);

  const isAdmin = user?.role_code === "admin";

  const enrichedProducts = products.map((product) =>
    enrichProduct(product, categories, orders)
  );

  const filteredProducts = enrichedProducts.filter((product) => {
    const query = productQuery.trim().toLowerCase();
    if (!query) {
      return true;
    }
    return product.name.toLowerCase().includes(query);
  });

  const draftTotal = draftItems.reduce((sum, item) => {
    return sum + item.unit_price * item.quantity;
  }, 0);

  const handleDateInputChange = (orderId, value) => {
    setDateDrafts((prev) => ({
      ...prev,
      [orderId]: value,
    }));
  };

  const handleSaveDate = (order) => {
    const nextDate = dateDrafts[order.id] ?? order.order_date;
    if (!nextDate) {
      return;
    }
    onUpdateOrderDate(order.id, nextDate);
  };

  return (
    <div>
      <div className="panel">
        <div className="page-bar">
          <h1>Управление заказами ({user.role_name})</h1>
          <button
            type="button"
            className="btn"
            onClick={onBack}
          >
            ← Назад
          </button>
        </div>

        <h2 style={{ marginTop: 0 }}>Оформление нового заказа</h2>
        <div className="filters-bar">
          <input
            type="text"
            className="input"
            value={productQuery}
            onChange={(event) => setProductQuery(event.target.value)}
            placeholder="Поиск товара по наименованию..."
          />

          <select
            className="select"
            value={targetClient ? String(targetClient.id) : ""}
            onChange={(event) => {
              const found = users.find(
                (item) => String(item.id) === event.target.value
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

          <div className="field-hint">
            Выберите товар ниже, чтобы указать размер и количество.
          </div>
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>Модель</th>
              <th>Категория</th>
              <th>Остаток</th>
              <th>Итоговая цена</th>
              <th>Действие</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.map((product) => (
              <tr key={product.id}>
                <td>
                  {product.manufacturer_name} | {product.name}
                </td>
                <td>{product.categoryName}</td>
                <td>
                  {product.stockLabel} ({product.totalStock} шт.)
                </td>
                <td>{formatPrice(product.discountedPrice)}</td>
                <td>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={product.totalStock <= 0}
                    onClick={() => onOpenProductForOrder(product.id)}
                  >
                    Выбрать размер
                  </button>
                </td>
              </tr>
            ))}
            {filteredProducts.length === 0 && (
              <tr>
                <td colSpan="5">Товары по запросу не найдены.</td>
              </tr>
            )}
          </tbody>
        </table>

        {draftItems.length > 0 && (
          <div style={{ marginTop: 18 }}>
            <div className="page-bar">
              <h3>
                Текущий черновик для{" "}
                {targetClient ? targetClient.full_name : user.full_name}
              </h3>
              <strong>Итого: {formatPrice(draftTotal)}</strong>
            </div>

            <table className="table">
              <thead>
                <tr>
                  <th>Модель</th>
                  <th>Размер</th>
                  <th>Кол-во</th>
                  <th>Цена за ед.</th>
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
              style={{ marginTop: 12, justifyContent: "flex-end" }}
            >
              <button
                type="button"
                className="btn btn-danger"
                onClick={onCancelOrder}
              >
                Отменить черновик
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={onConfirmOrder}
              >
                Сохранить заказ
              </button>
            </div>
          </div>
        )}
      </div>

      <h2>Список заказов ({orders.length})</h2>

      {orders.length === 0 && (
        <div className="panel">Оформленных заказов пока нет.</div>
      )}

      {orders.map((order) => {
        const orderTotal = calculateOrderTotal(order);
        const dateValue = dateDrafts[order.id] ?? order.order_date;

        return (
          <div
            key={order.id}
            className="panel"
          >
            <div className="page-bar">
              <div>
                <strong>Заказ №{order.id}</strong> — {order.client_full_name}
                <div className="field-hint">
                  Дата: {order.order_date} | Итоговая сумма:{" "}
                  <strong>{formatPrice(orderTotal)}</strong>
                </div>
              </div>

              <div className="header-actions">
                {isAdmin && (
                  <>
                    <input
                      type="date"
                      className="input"
                      style={{ width: "auto" }}
                      value={dateValue}
                      onChange={(event) =>
                        handleDateInputChange(order.id, event.target.value)
                      }
                    />
                    <button
                      type="button"
                      className="btn"
                      onClick={() => handleSaveDate(order)}
                    >
                      Сохранить дату
                    </button>
                  </>
                )}

                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => setConfirmDeleteOrderId(order.id)}
                >
                  Удалить заказ
                </button>
              </div>
            </div>

            {confirmDeleteOrderId === order.id && (
              <div className="notice notice-warning">
                <div className="notice-body">
                  <span
                    className="notice-icon"
                    aria-hidden="true"
                  >
                    ⚠️
                  </span>
                  <div>
                    <strong>Подтвердите удаление заказа №{order.id}</strong>
                    <div>
                      Операция необратима. Все списанные остатки вернутся в
                      каталог.
                    </div>
                  </div>
                </div>
                <div className="header-actions">
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => {
                      onDeleteOrder(order.id);
                      setConfirmDeleteOrderId(null);
                    }}
                  >
                    Да, удалить
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setConfirmDeleteOrderId(null)}
                  >
                    Отмена
                  </button>
                </div>
              </div>
            )}

            <table className="table">
              <thead>
                <tr>
                  <th>Модель</th>
                  <th>Размер</th>
                  <th>Количество</th>
                  <th>Цена за ед.</th>
                  <th>Сумма</th>
                  {isAdmin && <th>Действие</th>}
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => {
                  const isConfirmingThisItem =
                    confirmDeleteItem &&
                    confirmDeleteItem.orderId === order.id &&
                    confirmDeleteItem.itemId === item.id;

                  return (
                    <tr key={item.id}>
                      <td>
                        {item.manufacturer_name} | {item.product_name}
                      </td>
                      <td>{item.size}</td>
                      <td>{item.quantity}</td>
                      <td>{formatPrice(item.unit_price)}</td>
                      <td>{formatPrice(item.unit_price * item.quantity)}</td>
                      {isAdmin && (
                        <td>
                          {isConfirmingThisItem ? (
                            <div className="header-actions">
                              <button
                                type="button"
                                className="btn btn-danger"
                                onClick={() => {
                                  onDeleteOrderItem(order.id, item.id);
                                  setConfirmDeleteItem(null);
                                }}
                              >
                                Подтвердить
                              </button>
                              <button
                                type="button"
                                className="btn"
                                onClick={() => setConfirmDeleteItem(null)}
                              >
                                Отмена
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-danger"
                              onClick={() =>
                                setConfirmDeleteItem({
                                  orderId: order.id,
                                  itemId: item.id,
                                })
                              }
                            >
                              Удалить позицию
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {isAdmin &&
              confirmDeleteItem &&
              confirmDeleteItem.orderId === order.id && (
                <div
                  className="notice notice-warning"
                  style={{ marginTop: 12, marginBottom: 0 }}
                >
                  <div className="notice-body">
                    <span
                      className="notice-icon"
                      aria-hidden="true"
                    >
                      ⚠️
                    </span>
                    <div>
                      <strong>Необратимая операция</strong>
                      <div>
                        Удаление позиции из заказа отменить нельзя. Количество
                        товара будет возвращено на склад.
                      </div>
                    </div>
                  </div>
                </div>
              )}
          </div>
        );
      })}
    </div>
  );
}
