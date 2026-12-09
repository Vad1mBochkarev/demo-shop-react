import { useEffect, useState } from "react";
import rawMockData from "./data/mockData.json";
import { loadFromStorage, saveToStorage } from "./services/storage";
import { adjustProductStock } from "./utils/catalogLogic";
import NoticeBanner from "./components/NoticeBanner";
import CatalogPage from "./pages/CatalogPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import OrdersPage from "./pages/OrdersPage";

// Вариант А — магазин обуви «ООО «СтепМаркет»»
const ACTIVE_VARIANT = "variantA";
const STORAGE_KEY = `pr_de_state_${ACTIVE_VARIANT}`;

const initialDataset = rawMockData[ACTIVE_VARIANT];
const COMPANY_NAME = initialDataset.companyName;

const PAGE_TITLES = {
  catalog: `${COMPANY_NAME} — ${initialDataset.catalogTitle}`,
  detail: `${COMPANY_NAME} — Карточка товара`,
  login: `${COMPANY_NAME} — Авторизация`,
  orders: `${COMPANY_NAME} — Управление заказами`,
};

function loadInitialState() {
  return loadFromStorage(STORAGE_KEY, {
    products: initialDataset.products,
    orders: initialDataset.orders,
  });
}

export default function App() {
  const [initialState] = useState(loadInitialState);

  const [products, setProducts] = useState(initialState.products);
  const [orders, setOrders] = useState(initialState.orders);
  const users = initialDataset.users;
  const categories = initialDataset.categories;

  const [user, setUser] = useState(null);
  const [loginInput, setLoginInput] = useState("");

  const [screen, setScreen] = useState("catalog");
  const [prevScreen, setPrevScreen] = useState("catalog");
  const [selectedProductId, setSelectedProductId] = useState(null);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [sortBy, setSortBy] = useState("");

  const [draftItems, setDraftItems] = useState([]);
  const [targetClient, setTargetClient] = useState(null);

  const [notice, setNotice] = useState(null);

  useEffect(() => {
    document.title = PAGE_TITLES[screen] || COMPANY_NAME;
  }, [screen]);

  useEffect(() => {
    saveToStorage(STORAGE_KEY, { products, orders });
  }, [products, orders]);

  const navigateTo = (nextScreen) => {
    setPrevScreen(screen);
    setScreen(nextScreen);
  };

  const handleBack = () => {
    if (prevScreen && prevScreen !== screen) {
      setScreen(prevScreen);
    } else {
      setScreen("catalog");
    }
  };

  const handleOpenProduct = (productId) => {
    setSelectedProductId(productId);
    navigateTo("detail");
  };

  const handleLogin = (event) => {
    event.preventDefault();
    const cleanedLogin = loginInput.trim();

    if (!cleanedLogin) {
      setNotice({
        type: "error",
        title: "Ошибка авторизации",
        message: "Введите логин пользователя (например: client1, manager1, admin1).",
      });
      return;
    }

    const foundUser = users.find((item) => item.login === cleanedLogin);

    if (!foundUser) {
      setNotice({
        type: "error",
        title: "Ошибка авторизации",
        message: "Пользователь с таким логином не найден.",
      });
      return;
    }

    setUser(foundUser);
    setTargetClient(foundUser);
    setLoginInput("");
    setScreen("catalog");
    setNotice({
      type: "info",
      title: "Вход выполнен",
      message: `Добро пожаловать, ${foundUser.full_name} (${foundUser.role_name}).`,
    });
  };

  const handleLogout = () => {
    setUser(null);
    setTargetClient(null);
    setDraftItems([]);
    setSearch("");
    setCategoryId("all");
    setSortBy("");
    setScreen("catalog");
    setNotice({
      type: "info",
      title: "Выход из системы",
      message: "Вы перешли в гостевой режим.",
    });
  };

  const handleAddDraftItem = (newItem) => {
    setDraftItems((prev) => {
      const existing = prev.find(
        (item) => item.variant_id === newItem.variant_id
      );

      if (existing) {
        return prev.map((item) => {
          if (item.variant_id !== newItem.variant_id) {
            return item;
          }
          return {
            ...item,
            quantity: item.quantity + newItem.quantity,
          };
        });
      }

      return [...prev, newItem];
    });

    setNotice({
      type: "info",
      title: "Позиция добавлена в черновик",
      message: `${newItem.product_name} (размер ${newItem.size}, ${newItem.quantity} шт.).`,
    });
  };

  const handleRemoveDraftItem = (variantId) => {
    setDraftItems((prev) =>
      prev.filter((item) => item.variant_id !== variantId)
    );
  };

  const handleCancelOrder = () => {
    setDraftItems([]);
    setNotice({
      type: "warning",
      title: "Заказ отменён",
      message: "Черновик заказа очищен, остатки на складе не изменились.",
    });
  };

  const handleConfirmOrder = () => {
    const orderOwner = targetClient || user;
    if (!orderOwner || draftItems.length === 0) {
      return;
    }

    const nextOrderId =
      orders.length > 0
        ? Math.max(...orders.map((order) => order.id)) + 1
        : 1;

    const newOrder = {
      id: nextOrderId,
      user_id: orderOwner.id,
      client_full_name: orderOwner.full_name,
      order_date: new Date().toISOString().slice(0, 10),
      items: draftItems.map((item, index) => ({
        id: Date.now() + index,
        variant_id: item.variant_id,
        product_id: item.product_id,
        product_name: item.product_name,
        manufacturer_name: item.manufacturer_name,
        size: item.size,
        quantity: item.quantity,
        unit_price: item.unit_price,
      })),
    };

    setProducts((prev) => adjustProductStock(prev, newOrder.items, -1));
    setOrders((prev) => [newOrder, ...prev]);
    setDraftItems([]);
    setTargetClient(user);
    setScreen("catalog");
    setNotice({
      type: "info",
      title: "Заказ оформлен",
      message: `Заказ №${newOrder.id} успешно сохранён, остатки обновлены.`,
    });
  };

  const handleDeleteOrder = (orderId) => {
    const orderToDelete = orders.find((order) => order.id === orderId);
    if (!orderToDelete) {
      return;
    }

    setProducts((prev) => adjustProductStock(prev, orderToDelete.items, 1));
    setOrders((prev) => prev.filter((order) => order.id !== orderId));
    setNotice({
      type: "warning",
      title: "Заказ удалён",
      message: `Заказ №${orderId} удалён, списанные остатки возвращены в каталог.`,
    });
  };

  const handleUpdateOrderDate = (orderId, nextDate) => {
    if (user?.role_code !== "admin") {
      return;
    }

    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) {
          return order;
        }
        return {
          ...order,
          order_date: nextDate,
        };
      })
    );

    setNotice({
      type: "info",
      title: "Дата заказа изменена",
      message: `Для заказа №${orderId} установлена дата ${nextDate}.`,
    });
  };

  const handleDeleteOrderItem = (orderId, itemId) => {
    if (user?.role_code !== "admin") {
      return;
    }

    const targetOrder = orders.find((order) => order.id === orderId);
    if (!targetOrder) {
      return;
    }

    const removedItem = targetOrder.items.find((item) => item.id === itemId);
    if (!removedItem) {
      return;
    }

    setProducts((prev) => adjustProductStock(prev, [removedItem], 1));

    setOrders((prev) =>
      prev
        .map((order) => {
          if (order.id !== orderId) {
            return order;
          }
          return {
            ...order,
            items: order.items.filter((item) => item.id !== itemId),
          };
        })
        .filter((order) => order.items.length > 0)
    );

    setNotice({
      type: "warning",
      title: "Позиция удалена из заказа",
      message: `${removedItem.product_name} (${removedItem.quantity} шт.) возвращена на склад.`,
    });
  };

  const canManageOrders =
    user !== null &&
    (user.role_code === "manager" || user.role_code === "admin");

  const selectedProduct =
    products.find((product) => product.id === selectedProductId) || null;

  return (
    <div>
      <header className="app-header">
        <div
          className="brand"
          onClick={() => navigateTo("catalog")}
        >
          <img
            src="/logo.png"
            alt="Логотип"
          />
          <div>
            <div className="brand-title">{COMPANY_NAME}</div>
            <div className="brand-subtitle">Система оформления заказов</div>
          </div>
        </div>

        <div className="header-actions">
          {canManageOrders && (
            <button
              type="button"
              className="btn"
              onClick={() => navigateTo("orders")}
            >
              Заказы
            </button>
          )}

          {user ? (
            <>
              <div className="user-badge">
                <div className="user-fio">{user.full_name}</div>
                <div className="user-role">{user.role_name}</div>
              </div>
              <button
                type="button"
                className="btn"
                onClick={handleLogout}
              >
                Выйти
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigateTo("login")}
            >
              Войти
            </button>
          )}
        </div>
      </header>

      <main className="container">
        <NoticeBanner
          notice={notice}
          onClose={() => setNotice(null)}
        />

        {screen === "login" && (
          <div className="panel login-box">
            <div className="page-bar">
              <h1>Авторизация</h1>
              <button
                type="button"
                className="btn"
                onClick={handleBack}
              >
                ← Назад
              </button>
            </div>
            <form onSubmit={handleLogin}>
              <label htmlFor="login-input">
                <strong>Логин пользователя:</strong>
              </label>
              <input
                id="login-input"
                className="input"
                value={loginInput}
                onChange={(event) => setLoginInput(event.target.value)}
                placeholder="Например: client1, manager1, admin1"
              />
              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: "100%", marginTop: 12 }}
              >
                Войти
              </button>
            </form>
          </div>
        )}

        {screen === "catalog" && (
          <CatalogPage
            catalogTitle={initialDataset.catalogTitle}
            user={user}
            products={products}
            categories={categories}
            orders={orders}
            search={search}
            onSearchChange={setSearch}
            categoryId={categoryId}
            onCategoryChange={setCategoryId}
            sortBy={sortBy}
            onSortChange={setSortBy}
            draftItems={draftItems}
            onConfirmOrder={handleConfirmOrder}
            onCancelOrder={handleCancelOrder}
            onSelectProduct={handleOpenProduct}
          />
        )}

        {screen === "detail" && (
          <ProductDetailPage
            key={selectedProductId}
            product={selectedProduct}
            categories={categories}
            orders={orders}
            user={user}
            users={users}
            targetClient={targetClient}
            onSelectTargetClient={setTargetClient}
            draftItems={draftItems}
            onAddDraftItem={handleAddDraftItem}
            onRemoveDraftItem={handleRemoveDraftItem}
            onConfirmOrder={handleConfirmOrder}
            onCancelOrder={handleCancelOrder}
            onGoToLogin={() => navigateTo("login")}
            onBack={handleBack}
          />
        )}

        {screen === "orders" && canManageOrders && (
          <OrdersPage
            user={user}
            users={users}
            products={products}
            categories={categories}
            orders={orders}
            targetClient={targetClient}
            onSelectTargetClient={setTargetClient}
            draftItems={draftItems}
            onRemoveDraftItem={handleRemoveDraftItem}
            onConfirmOrder={handleConfirmOrder}
            onCancelOrder={handleCancelOrder}
            onOpenProductForOrder={handleOpenProduct}
            onDeleteOrder={handleDeleteOrder}
            onUpdateOrderDate={handleUpdateOrderDate}
            onDeleteOrderItem={handleDeleteOrderItem}
            onBack={handleBack}
          />
        )}
      </main>
    </div>
  );
}
