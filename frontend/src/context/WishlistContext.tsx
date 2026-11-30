
'use client';

import React, {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
} from 'react';
import type { Product } from '@/types';

interface WishlistContextType {
  wishlist: Product[];
  toggleWishlist: (product: Product) => void;
  isWishlisted: (id: Product['id']) => boolean;
  totalWishlist: number;
}

const STORAGE_KEY = 'mendadak_outdoor_wishlist';
const CHANGE_EVENT = 'wishlist-storage-change';

const WishlistContext = createContext<WishlistContextType | undefined>(
  undefined
);

function getSnapshot(): string | null {
  return localStorage.getItem(STORAGE_KEY);
}

function getServerSnapshot(): null {
  return null;
}

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(CHANGE_EVENT, callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function parseWishlist(value: string | null): Product[] {
  if (!value) return [];

  try {
    const parsed: unknown = JSON.parse(value);

    if (!Array.isArray(parsed)) return [];

    return parsed as Product[];
  } catch (error) {
    console.error('Gagal memparsing wishlist:', error);
    return [];
  }
}

export function WishlistProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const storedValue = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const wishlist = useMemo(
    () => parseWishlist(storedValue),
    [storedValue]
  );

  const toggleWishlist = (product: Product) => {
    const currentWishlist = parseWishlist(getSnapshot());

    const exists = currentWishlist.some(
      (item) => item.id === product.id
    );

    const updatedWishlist = exists
      ? currentWishlist.filter((item) => item.id !== product.id)
      : [...currentWishlist, product];

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedWishlist)
      );

      window.dispatchEvent(new Event(CHANGE_EVENT));
    } catch (error) {
      console.error('Gagal menyimpan wishlist:', error);
    }
  };

  const isWishlisted = (id: Product['id']) =>
    wishlist.some((item) => item.id === id);

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        toggleWishlist,
        isWishlisted,
        totalWishlist: wishlist.length,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error(
      'useWishlist harus digunakan di dalam WishlistProvider'
    );
  }

  return context;
}
