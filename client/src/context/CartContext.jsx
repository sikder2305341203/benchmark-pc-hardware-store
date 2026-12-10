import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const CART_STORAGE_KEY = 'kova_cart_v1';
const RECENT_ORDERS_KEY = 'kova_recent_orders_v1';

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [recentOrders, setRecentOrders] = useState(() => {
    try {
      const saved = localStorage.getItem(RECENT_ORDERS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [promo, setPromo] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(recentOrders));
    } catch {
      // Ignore storage quota errors
    }
  }, [recentOrders]);

  const addItem = (product, colorName, quantity = 1) => {
    const chosenColor = colorName || product.colors?.[0]?.name || 'Standard';
    setItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.productId === product.id && item.color === chosenColor
      );
      if (existingIndex !== -1) {
        const updated = [...prev];
        const nextQty = Math.min(product.stock, updated[existingIndex].quantity + quantity);
        updated[existingIndex] = { ...updated[existingIndex], quantity: nextQty };
        return updated;
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          color: chosenColor,
          stock: product.stock,
          quantity: Math.min(product.stock, quantity)
        }
      ];
    });
  };

  const updateQuantity = (productId, color, nextQty) => {
    if (nextQty <= 0) {
      removeItem(productId, color);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.productId === productId && item.color === color
          ? { ...item, quantity: Math.min(item.stock, nextQty) }
          : item
      )
    );
  };

  const removeItem = (productId, color) => {
    setItems((prev) =>
      prev.filter((item) => !(item.productId === productId && item.color === color))
    );
  };

  const clearCart = () => {
    setItems([]);
    setPromo(null);
  };

  const saveRecentOrder = (order) => {
    setRecentOrders((prev) => [
      { orderNumber: order.orderNumber, total: order.pricing.total, date: order.createdAt },
      ...prev.filter((o) => o.orderNumber !== order.orderNumber).slice(0, 4)
    ]);
  };

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => Math.round(items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100) / 100,
    [items]
  );

  const discount = useMemo(() => {
    if (!promo) return 0;
    if (subtotal < (promo.minSubtotal || 0)) return 0;
    if (promo.type === 'percent') {
      return Math.round(subtotal * (promo.value / 100) * 100) / 100;
    }
    return 0;
  }, [promo, subtotal]);

  const qualifiesFreeShipping =
    subtotal >= 100 || (promo && promo.type === 'freeship');
  const shipping = subtotal === 0 || qualifiesFreeShipping ? 0 : 12;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const tax = Math.round(discountedSubtotal * 0.08 * 100) / 100;
  const total = Math.round((discountedSubtotal + shipping + tax) * 100) / 100;

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        discount,
        shipping,
        tax,
        total,
        promo,
        setPromo,
        isCartOpen,
        setIsCartOpen,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        recentOrders,
        saveRecentOrder
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
