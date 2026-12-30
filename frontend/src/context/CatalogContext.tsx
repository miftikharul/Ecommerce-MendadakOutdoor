'use client';

import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

interface CatalogContextType {
  // Satu-satunya tempat saringan katalog disimpan (kategori ada di URL), dipakai navbar, footer, dan katalog.
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  priceRange: string;
  setPriceRange: (range: string) => void;
  resetFilters: () => void;
  // Mengganti saringan dengan kata ini, lalu membawa pengunjung ke daftar produk.
  showResults: (query: string) => void;
  resultsRequest: number;
  // true sekali saja untuk tiap permintaan, supaya kembali ke katalog tidak menggulir ulang.
  takeResultsRequest: () => boolean;
}

const CatalogContext = createContext<CatalogContextType | undefined>(undefined);

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [priceRange, setPriceRange] = useState('semua');
  const [resultsRequest, setResultsRequest] = useState(0);
  const isRequestPending = useRef(false);

  const resetFilters = useCallback(() => {
    isRequestPending.current = false;
    setSearchQuery('');
    setPriceRange('semua');
  }, []);

  const showResults = useCallback((query: string) => {
    isRequestPending.current = true;
    setSearchQuery(query);
    setPriceRange('semua');
    setResultsRequest((count) => count + 1);
  }, []);

  const takeResultsRequest = useCallback(() => {
    const pending = isRequestPending.current;
    isRequestPending.current = false;
    return pending;
  }, []);

  const value = useMemo(
    () => ({
      searchQuery,
      setSearchQuery,
      priceRange,
      setPriceRange,
      resetFilters,
      showResults,
      resultsRequest,
      takeResultsRequest,
    }),
    [searchQuery, priceRange, resetFilters, showResults, resultsRequest, takeResultsRequest],
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const context = useContext(CatalogContext);
  if (!context) throw new Error('useCatalog harus digunakan di dalam CatalogProvider');
  return context;
}
