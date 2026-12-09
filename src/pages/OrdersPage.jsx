import { useEffect, useState } from "react";
import {
  deleteOrder,
  fetchOrders,
  updateOrderStatus,
} from "../services/api";
import {
  formatDate,
  formatPrice,
  getRoleLabel,
  getStatusLabel,
} from "../utils/catalogLogic";

export default function OrdersPage({ user, onNotify, onBack }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [busyOrderId, setBusyOrderId] = useState(null);

  const isManagerOrAdmin =
    user.role === "manager" || user.role === "admin";
  const isAdmin = user.role === "admin";

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      setLoading(true);
      setErrorMessage("");

      try {
        const data = await fetchOrders(user.id);
        if (active) {
          setOrders(data);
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

    loadOrders();

    return () => {
      active = false;
    };
  }, [user.id]);

  const handleStatusChange = async (orderId, nextStatus) => {
    if (busyOrderId !== null) {
      return;
    }

    setBusyOrderId(orderId);
    setErrorMessage("");

    try {
      const updated = await updateOrderStatus(user.id, orderId, nextStatus);
      setOrders((prev) =>
        prev.map((order) => (order.id === orderId ? updated : order))
      );

      onNotify({
        type: nextStatus === "cancelled" ? "warning" : "info",
        title: "Статус заказа обновлён",
        message:
          nextStatus === "cancelled"
            ? `Заказ №${orderId} отменён, остаток возвращён на склад.`
            : `Заказ №${orderId} переведён в статус «${getStatusLabel(nextStatus)}».`,
      });
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleDelete = async (orderId) => {
    if (busyOrderId !== null) {
      return;
    }

    setBusyOrderId(orderId);
    setErrorMessage("");

    try {
      await deleteOrder(user.id, orderId);
      setOrders((prev) => prev.filter((order) => order.id !== orderId));

      onNotify({
        type: "warning",
        title: "Заказ удалён",
        message: `Заказ №${orderId} удалён из базы данных.`,
      });
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setBusyOrderId(null);
    }
  };

  return (
    <div className="panel">
      <div className="page-bar">
        <h1>Заказы ({getRoleLabel(user.role)})</h1>
        <button
          type="button"
          className="btn"
          onClick={onBack}
        >
          ← Назад
        </button>
      </div>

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
              <strong>Ошибка</strong>
              <div>{errorMessage}</div>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <p>Загрузка...</p>
      ) : orders.length === 0 ? (
        <p>Заказов пока нет.</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>№</th>
              <th>Дата</th>
              <th>Клиент</th>
              <th>Товар</th>
              <th>Кол-во</th>
              <th>Сумма</th>
              <th>Статус</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => {
              const isBusy = busyOrderId === order.id;

              return (
                <tr key={order.id}>
                  <td>{order.id}</td>
                  <td>{formatDate(order.createdAt)}</td>
                  <td>{order.User?.fullName || `ID ${order.userId}`}</td>
                  <td>{order.Product?.name || `Товар #${order.productId}`}</td>
                  <td>{order.quantity}</td>
                  <td>{formatPrice(order.totalPrice)}</td>
                  <td>
                    {getStatusLabel(order.status)} ({order.status})
                  </td>
                  <td>
                    <div className="header-actions">
                      {isManagerOrAdmin && order.status === "new" && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={isBusy}
                          onClick={() =>
                            handleStatusChange(order.id, "completed")
                          }
                        >
                          {isBusy ? "Загрузка..." : "Выполнить"}
                        </button>
                      )}

                      {order.status !== "cancelled" && (
                        <button
                          type="button"
                          className="btn"
                          disabled={isBusy}
                          onClick={() =>
                            handleStatusChange(order.id, "cancelled")
                          }
                        >
                          {isBusy ? "Загрузка..." : "Отменить"}
                        </button>
                      )}

                      {isAdmin && (
                        <button
                          type="button"
                          className="btn btn-danger"
                          disabled={isBusy}
                          onClick={() => handleDelete(order.id)}
                        >
                          {isBusy ? "Загрузка..." : "Удалить"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
