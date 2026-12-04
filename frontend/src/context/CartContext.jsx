import React, { createContext, useContext, useEffect, useState } from 'react';

const CART_KEY = 'foodhub_cart';
const CartContext = createContext(null);

function loadInitialCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : { restaurant: null, items: [] };
  } catch {
    return { restaurant: null, items: [] };
  }
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(loadInitialCart);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  const addItem = (restaurant, menuItem) => {
    setCart((prev) => {
      if (prev.restaurant && prev.restaurant.id !== restaurant.id && prev.items.length > 0) {
        const confirmed = window.confirm(
          `Your cart has items from "${prev.restaurant.name}". Clear cart and add from "${restaurant.name}"?`
        );
        if (!confirmed) return prev;
        return {
          restaurant: {
            id: restaurant.id,
            name: restaurant.name,
            delivery_fee: Number(restaurant.delivery_fee) || 0
          },
          items: [{ ...menuItem, quantity: 1 }]
        };
      }

      const existing = prev.items.find((i) => i.id === menuItem.id);
      const nextItems = existing
        ? prev.items.map((i) => (i.id === menuItem.id ? { ...i, quantity: i.quantity + 1 } : i))
        : [...prev.items, { ...menuItem, quantity: 1 }];

      return {
        restaurant: {
          id: restaurant.id,
          name: restaurant.name,
          delivery_fee: Number(restaurant.delivery_fee) || 0
        },
        items: nextItems
      };
    });
  };

  const updateQuantity = (itemId, delta) => {
    setCart((prev) => {
      const nextItems = prev.items
        .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0);
      return {
        restaurant: nextItems.length > 0 ? prev.restaurant : null,
        items: nextItems
      };
    });
  };

  const clearCart = () => {
    setCart({ restaurant: null, items: [] });
  };

  const itemCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const deliveryFee = cart.items.length > 0 ? Number(cart.restaurant?.delivery_fee || 0) : 0;
  const total = subtotal + deliveryFee;

  return (
    <CartContext.Provider
      value={{ cart, addItem, updateQuantity, clearCart, itemCount, subtotal, deliveryFee, total }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
