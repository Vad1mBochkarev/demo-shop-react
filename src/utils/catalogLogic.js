const ROLE_LABELS = {
  client: "Клиент",
  manager: "Менеджер",
  admin: "Администратор",
};

const STATUS_LABELS = {
  new: "Новый",
  completed: "Выполнен",
  cancelled: "Отменён",
};

export function getStockLabel(stock) {
  return stock > 5 ? "много" : "мало";
}

export function isLowStock(stock) {
  return stock <= 3;
}

export function getRoleLabel(role) {
  return ROLE_LABELS[role] || role;
}

export function getStatusLabel(status) {
  return STATUS_LABELS[status] || status;
}

export function formatPrice(amount) {
  return `${Number(amount).toLocaleString("ru-RU")} ₽`;
}

export function formatDate(isoDate) {
  if (!isoDate) {
    return "—";
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return String(isoDate);
  }
  return date.toLocaleDateString("ru-RU");
}
