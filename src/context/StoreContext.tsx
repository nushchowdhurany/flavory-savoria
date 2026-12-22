'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, SEED_CATEGORIES, SEED_PRODUCTS } from '../data/seedData';
import {
  fetchAllCategoriesAdmin,
  fetchAllProductsAdmin,
  fetchPublicCategories,
  fetchPublicProducts,
  fetchRestaurantSettings,
  seedInitialCatalogIfEmpty,
} from '../services/firestoreService';
import type { Category, Product, RestaurantSettings } from '../types/restaurant';
import { useAuth } from './AuthContext';

interface StoreContextValue {
  categories: Category[];
  products: Product[];
  settings: RestaurantSettings;
  loading: boolean;
  isLiveSynced: boolean;
  refreshStore: () => Promise<void>;
  refreshAdminStore: () => Promise<{ categories: Category[]; products: Product[] }>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { isAdmin } = useAuth();
  const [categories, setCategories] = useState<Category[]>(SEED_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [settings, setSettings] = useState<RestaurantSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [isLiveSynced, setIsLiveSynced] = useState(false);

  const refreshStore = useCallback(async () => {
    setLoading(true);
    try {
      const [dbCats, dbProds, dbSettings] = await Promise.all([
        fetchPublicCategories(),
        fetchPublicProducts(),
        fetchRestaurantSettings(),
      ]);

      if (dbCats.length > 0) {
        setCategories(dbCats);
        setIsLiveSynced(true);
      } else {
        setCategories(SEED_CATEGORIES);
      }

      if (dbProds.length > 0) {
        const seedById = new Map(SEED_PRODUCTS.map((p) => [p.id, p]));
        const fixedImageIds = new Set([
          'prod-wild-mushroom-pizza',
          'prod-prosciutto-fig-pizza',
          'prod-crispy-chicken-brioche',
          'prod-crispy-calamari',
          'prod-tuscan-half-chicken',
        ]);
        const normalizedDbProds = dbProds.map((p) => {
          const seedMatch = seedById.get(p.id);
          if (fixedImageIds.has(p.id) && seedMatch && p.images?.[0] !== seedMatch.images[0]) {
            return { ...p, images: seedMatch.images, variations: seedMatch.variations };
          }
          return p;
        });

        if (normalizedDbProds.length <= 35) {
          const existingIds = new Set(normalizedDbProds.map((p) => p.id));
          const missing = SEED_PRODUCTS.filter((p) => !existingIds.has(p.id));
          setProducts([...normalizedDbProds, ...missing]);
        } else {
          setProducts(normalizedDbProds);
        }
        setIsLiveSynced(true);
      } else {
        setProducts(SEED_PRODUCTS);
      }

      if (dbSettings) {
        if (dbSettings.restaurantName === 'Aurelia') {
          setSettings({
            ...dbSettings,
            restaurantName: DEFAULT_SETTINGS.restaurantName,
            email: dbSettings.email === 'concierge@aureliatable.com' ? DEFAULT_SETTINGS.email : dbSettings.email,
          });
        } else {
          setSettings(dbSettings);
        }
      }
    } catch {
      // Keep seed catalog active on transient offline states
      setCategories(SEED_CATEGORIES);
      setProducts(SEED_PRODUCTS);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshAdminStore = useCallback(async () => {
    await seedInitialCatalogIfEmpty();
    const [allCats, allProds, dbSettings] = await Promise.all([
      fetchAllCategoriesAdmin(),
      fetchAllProductsAdmin(),
      fetchRestaurantSettings(),
    ]);
    if (allCats.length > 0) setCategories(allCats.filter((c) => c.active));
    if (allProds.length > 0) setProducts(allProds.filter((p) => p.published));
    if (dbSettings) setSettings(dbSettings);
    setIsLiveSynced(true);
    return { categories: allCats, products: allProds };
  }, []);

  useEffect(() => {
    refreshStore();
  }, [refreshStore]);

  useEffect(() => {
    if (isAdmin) {
      seedInitialCatalogIfEmpty()
        .then(() => refreshStore())
        .catch(() => {});
    }
  }, [isAdmin, refreshStore]);

  return (
    <StoreContext.Provider
      value={{
        categories,
        products,
        settings,
        loading,
        isLiveSynced,
        refreshStore,
        refreshAdminStore,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
