import { createClient } from "@/lib/supabase/client";
import { decryptText, encryptText } from "@/lib/vault/crypto";
import { DEFAULT_CATEGORIES } from "@/lib/ai/analysis-types";
import { CatalogError, createCatalog, parseCatalog, type Catalog } from "@/lib/catalog/catalog";

// Loads and saves the user's catalog (category and tag names) as one
// encrypted value. The database sees only ciphertext.

const context = (userId: string) => `catalog:${userId}`;

export async function loadCatalog(key: CryptoKey, userId: string): Promise<Catalog> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("user_catalog")
    .select("catalog_enc")
    .eq("user_id", userId)
    .maybeSingle<{ catalog_enc: string }>();
  if (error) {
    if (error.code === "PGRST205" || error.code === "42P01") {
      throw new CatalogError("טבלת הקטגוריות עוד לא נוצרה ב-Supabase (צריך להריץ את 0006_user_catalog.sql).");
    }
    throw new CatalogError("לא הצלחנו לטעון את הקטגוריות והתגיות. נסה שוב.");
  }

  if (!data) {
    // First use: start with the default categories.
    const catalog = createCatalog(DEFAULT_CATEGORIES);
    await saveCatalog(key, userId, catalog, true);
    return catalog;
  }

  try {
    return parseCatalog(JSON.parse(await decryptText(key, data.catalog_enc, context(userId))));
  } catch {
    throw new CatalogError("לא הצלחנו לפענח את הקטגוריות והתגיות.");
  }
}

export async function saveCatalog(key: CryptoKey, userId: string, catalog: Catalog, insert = false) {
  const supabase = createClient();
  const catalog_enc = await encryptText(key, JSON.stringify(catalog), context(userId));
  const { error } = insert
    ? await supabase.from("user_catalog").insert({ user_id: userId, catalog_enc })
    : await supabase
        .from("user_catalog")
        .update({ catalog_enc, updated_at: new Date().toISOString() })
        .eq("user_id", userId);
  if (error) throw new CatalogError("שמירת הקטגוריות והתגיות נכשלה. נסה שוב.");
}
