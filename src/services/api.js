const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3000/api";

async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_URL}${path}`, options);
  } catch {
    const networkError = new Error(
      "Не удалось подключиться к серверу. Проверьте, что бэкенд запущен."
    );
    networkError.status = 0;
    throw networkError;
  }

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      (data && data.error) || `Ошибка сервера (код ${response.status})`;
    const apiError = new Error(message);
    apiError.status = response.status;
    throw apiError;
  }

  return data;
}

export function loginUser(login) {
  return request("/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ login }),
  });
}

export function fetchCategories() {
  return request("/categories");
}

export function fetchProducts({ search = "", categoryId = "all", sort = "" } = {}) {
  const params = new URLSearchParams();

  if (search && search.trim()) {
    params.set("search", search.trim());
  }

  if (categoryId && categoryId !== "all") {
    params.set("categoryId", String(categoryId));
  }

  if (sort) {
    params.set("sort", sort);
  }

  const queryString = params.toString();
  const path = queryString ? `/products?${queryString}` : "/products";
  return request(path);
}

export function fetchProductById(id) {
  return request(`/products/${id}`);
}

export function fetchOrders(userId) {
  return request("/orders", {
    headers: {
      "x-user-id": String(userId),
    },
  });
}

export function createOrder(userId, { productId, quantity }) {
  return request("/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-user-id": String(userId),
    },
    body: JSON.stringify({ productId, quantity }),
  });
}

export function updateOrderStatus(userId, orderId, status) {
  return request(`/orders/${orderId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "x-user-id": String(userId),
    },
    body: JSON.stringify({ status }),
  });
}

export function deleteOrder(userId, orderId) {
  return request(`/orders/${orderId}`, {
    method: "DELETE",
    headers: {
      "x-user-id": String(userId),
    },
  });
}
