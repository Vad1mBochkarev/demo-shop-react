// Вычисление прошлого календарного месяца с учётом перехода через январь
export function hasOrdersInPreviousMonth(productId, orders, today = new Date()) {
  const prevMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const targetYear = prevMonthDate.getFullYear();
  const targetMonth = prevMonthDate.getMonth();

  return orders.some((order) => {
    const orderDate = new Date(order.order_date);
    const samePrevMonth =
      orderDate.getFullYear() === targetYear &&
      orderDate.getMonth() === targetMonth;

    if (!samePrevMonth) {
      return false;
    }

    return order.items.some((item) => item.product_id === productId);
  });
}

export function enrichProduct(product, categories, orders) {
  const totalStock = product.variants.reduce((sum, variant) => {
    return sum + variant.quantity;
  }, 0);

  const hasPrevOrders = hasOrdersInPreviousMonth(product.id, orders);
  const discountPercent = hasPrevOrders ? 0 : 25;
  const discountedPrice = Math.round(
    product.base_price * (1 - discountPercent / 100)
  );

  const category = categories.find((item) => item.id === product.category_id);
  const categoryName = category
    ? category.name
    : product.category_name || "Без категории";

  return {
    ...product,
    categoryName,
    totalStock,
    stockLabel: totalStock > 5 ? "много" : "мало",
    isLowStock: totalStock <= 3,
    discountPercent,
    discountedPrice,
  };
}

export function filterAndSortProducts(
  enrichedProducts,
  { search, categoryId, sortBy }
) {
  const query = search.trim().toLowerCase();

  return enrichedProducts
    .filter((item) => {
      if (categoryId && categoryId !== "all") {
        if (String(item.category_id) !== String(categoryId)) {
          return false;
        }
      }

      if (!query) {
        return true;
      }

      const nameMatches = item.name.toLowerCase().includes(query);
      const descriptionMatches = item.description.toLowerCase().includes(query);
      return nameMatches || descriptionMatches;
    })
    .sort((a, b) => {
      if (sortBy === "price_asc") {
        return a.discountedPrice - b.discountedPrice;
      }
      if (sortBy === "price_desc") {
        return b.discountedPrice - a.discountedPrice;
      }
      return 0;
    });
}

// Иммутабельное изменение остатков: deltaSign = -1 (списание) или +1 (возврат)
export function adjustProductStock(products, items, deltaSign) {
  const deltaByVariantId = {};

  items.forEach((item) => {
    const prevDelta = deltaByVariantId[item.variant_id] || 0;
    deltaByVariantId[item.variant_id] = prevDelta + item.quantity * deltaSign;
  });

  return products.map((product) => {
    const hasAffectedVariant = product.variants.some(
      (variant) => deltaByVariantId[variant.id] !== undefined
    );

    if (!hasAffectedVariant) {
      return product;
    }

    return {
      ...product,
      variants: product.variants.map((variant) => {
        const delta = deltaByVariantId[variant.id];
        if (delta === undefined) {
          return variant;
        }

        const nextQuantity = Math.max(0, variant.quantity + delta);
        return {
          ...variant,
          quantity: nextQuantity,
        };
      }),
    };
  });
}

export function calculateOrderTotal(order) {
  return order.items.reduce((sum, item) => {
    return sum + item.unit_price * item.quantity;
  }, 0);
}

export function formatPrice(amount) {
  return `${Number(amount).toLocaleString("ru-RU")} ₽`;
}