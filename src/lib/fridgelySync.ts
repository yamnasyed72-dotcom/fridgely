import { Ingredient, ShoppingItem, StorageCategory } from '../types/fridgely';
import { supabase } from './supabase';

const VALID_CATEGORIES: StorageCategory[] = ['Fridge', 'Freezer', 'Pantry'];

function normalizeCategory(value?: string | null): StorageCategory {
  if (value && VALID_CATEGORIES.includes(value as StorageCategory)) {
    return value as StorageCategory;
  }
  return 'Fridge';
}

export async function getAuthenticatedUserId(): Promise<string | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) return null;
  return data.session?.user?.id ?? null;
}

export async function fetchInventoryFromSupabase(userId: string): Promise<Ingredient[] | null> {
  const { data, error } = await supabase
    .from('inventory_items')
    .select('id, name, quantity, unit, category, purchase_date, expiry_date')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error || !data) return null;

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    quantity: Number(row.quantity) || 1,
    unit: row.unit || 'pcs',
    category: normalizeCategory(row.category),
    purchaseDate: row.purchase_date,
    expiryDate: row.expiry_date,
  }));
}

export async function upsertInventoryItemToSupabase(userId: string, item: Ingredient) {
  const { data, error } = await supabase
    .from('inventory_items')
    .upsert(
      {
        id: item.id,
        user_id: userId,
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        category: item.category,
        purchase_date: item.purchaseDate,
        expiry_date: item.expiryDate,
      },
      { onConflict: 'id' }
    )
    .select('id')
    .single();

  return { id: data?.id ?? item.id, error };
}

export async function deleteInventoryItemFromSupabase(userId: string, id: string) {
  return supabase.from('inventory_items').delete().eq('id', id).eq('user_id', userId);
}

export async function fetchShoppingFromSupabase(userId: string): Promise<ShoppingItem[] | null> {
  const { data, error } = await supabase
    .from('shopping_items')
    .select('id, name, amount, checked, from_recipe')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error || !data) return null;

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    amount: row.amount || '1',
    checked: Boolean(row.checked),
    fromRecipe: row.from_recipe ?? undefined,
  }));
}

export async function upsertShoppingItemToSupabase(userId: string, item: ShoppingItem) {
  const { data, error } = await supabase
    .from('shopping_items')
    .upsert(
      {
        id: item.id,
        user_id: userId,
        name: item.name,
        amount: item.amount,
        checked: item.checked,
        from_recipe: item.fromRecipe ?? null,
      },
      { onConflict: 'id' }
    )
    .select('id')
    .single();

  return { id: data?.id ?? item.id, error };
}

export async function deleteShoppingItemFromSupabase(userId: string, id: string) {
  return supabase.from('shopping_items').delete().eq('id', id).eq('user_id', userId);
}