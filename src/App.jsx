import { useEffect, useState } from "react";
import { loginUser } from "./services/api";
import {
  clearUserFromStorage,
  loadUserFromStorage,
  saveUserToStorage,
} from "./services/storage";
import { getRoleLabel } from "./utils/catalogLogic";
import NoticeBanner from "./components/NoticeBanner";
import CatalogPage from "./pages/CatalogPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import OrdersPage from "./pages/OrdersPage";

const COMPANY_NAME = "ООО «СтепМаркет»";
const CATALOG_TITLE = "Каталог обуви";

const PAGE_TITLES = {
  catalog: `${COMPANY_NAME} — ${CATALOG_TITLE}`,
  detail: `${COMPANY_NAME} — Карточка товара`,
  login: `${COMPANY_NAME} — Авторизация`,
  orders: `${COMPANY_NAME} — Заказы`,
};

export default function App() {
  const [user, setUser] = useState(loadUserFromStorage);
  const [loginInput, setLoginInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [screen, setScreen] = useState("catalog");
  const [prevScreen, setPrevScreen] = useState("catalog");
  const [selectedProductId, setSelectedProductId] = useState(null);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [sortBy, setSortBy] = useState("");

  const [notice, setNotice] = useState(null);

  useEffect(() => {
    document.title = PAGE_TITLES[screen] || COMPANY_NAME;
  }, [screen]);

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

  const handleLogin = async (event) => {
    event.preventDefault();
    const cleanedLogin = loginInput.trim();

    if (!cleanedLogin) {
      setLoginError("Введите логин пользователя.");
      return;
    }

    setLoginLoading(true);
    setLoginError("");

    try {
      const authenticatedUser = await loginUser(cleanedLogin);
      setUser(authenticatedUser);
      saveUserToStorage(authenticatedUser);
      setLoginInput("");
      setScreen("catalog");
      setNotice({
        type: "info",
        title: "Вход выполнен",
        message: `Добро пожаловать, ${authenticatedUser.fullName} (${getRoleLabel(authenticatedUser.role)}).`,
      });
    } catch (error) {
      setLoginError(error.message);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    clearUserFromStorage();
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
          {user && (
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
                <div className="user-fio">{user.fullName}</div>
                <div className="user-role">{getRoleLabel(user.role)}</div>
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
              onClick={() => {
                setLoginError("");
                navigateTo("login");
              }}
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
                disabled={loginLoading}
                onChange={(event) => {
                  setLoginInput(event.target.value);
                  setLoginError("");
                }}
                placeholder="Например: client1, manager1, admin1"
              />

              {loginError && (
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
                    <div>{loginError}</div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                disabled={loginLoading}
                style={{ width: "100%", marginTop: 12 }}
              >
                {loginLoading ? "Загрузка..." : "Войти"}
              </button>
            </form>
          </div>
        )}

        {screen === "catalog" && (
          <CatalogPage
            catalogTitle={CATALOG_TITLE}
            user={user}
            search={search}
            onSearchChange={setSearch}
            categoryId={categoryId}
            onCategoryChange={setCategoryId}
            sortBy={sortBy}
            onSortChange={setSortBy}
            onSelectProduct={handleOpenProduct}
          />
        )}

        {screen === "detail" && (
          <ProductDetailPage
            key={selectedProductId}
            productId={selectedProductId}
            user={user}
            onNotify={setNotice}
            onGoToLogin={() => navigateTo("login")}
            onBack={handleBack}
          />
        )}

        {screen === "orders" && user && (
          <OrdersPage
            user={user}
            onNotify={setNotice}
            onBack={handleBack}
          />
        )}
      </main>
    </div>
  );
}
