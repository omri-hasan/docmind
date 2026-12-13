"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useVault } from "@/components/vault/vault-provider";
import { CatalogError, findById, type Catalog } from "@/lib/catalog/catalog";
import { loadCatalog, saveCatalog } from "@/lib/catalog/store";

// Shares the decrypted catalog with every signed-in page. Rendered inside
// <VaultGate>, so the vault is always unlocked here.

type CatalogContextValue = {
  catalog: Catalog | null;
  error?: string;
  /** Saves a new version of the catalog. Throws CatalogError on failure. */
  save: (next: Catalog) => Promise<void>;
  categoryName: (id: string | undefined) => string | undefined;
  tagNames: (ids: string[] | undefined) => string[];
};

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const { key, userId } = useVault();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState<string>();
  const loading = useRef(false);

  useEffect(() => {
    if (loading.current) return;
    loading.current = true;
    loadCatalog(key, userId)
      .then(setCatalog)
      .catch((err) =>
        setError(err instanceof CatalogError ? err.message : "לא הצלחנו לטעון את הקטגוריות."),
      )
      .finally(() => {
        loading.current = false;
      });
  }, [key, userId]);

  const save = useCallback(
    async (next: Catalog) => {
      await saveCatalog(key, userId, next);
      setCatalog(next);
    },
    [key, userId],
  );

  const value = useMemo<CatalogContextValue>(
    () => ({
      catalog,
      error,
      save,
      categoryName: (id) => (catalog ? findById(catalog.categories, id)?.name : undefined),
      tagNames: (ids) =>
        catalog && ids
          ? ids.flatMap((id) => {
              const name = findById(catalog.tags, id)?.name;
              return name ? [name] : [];
            })
          : [],
    }),
    [catalog, error, save],
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const value = useContext(CatalogContext);
  if (!value) throw new Error("useCatalog must be used inside <CatalogProvider>");
  return value;
}
