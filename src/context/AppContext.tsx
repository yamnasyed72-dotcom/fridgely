import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import { INITIAL_INGREDIENTS, RECIPES } from '../data/recipes';
import {
  deleteInventoryItemFromSupabase,
  deleteShoppingItemFromSupabase,
  fetchInventoryFromSupabase,
  fetchShoppingFromSupabase,
  getAuthenticatedUserId,
  upsertInventoryItemToSupabase,
  upsertShoppingItemToSupabase,
} from '../lib/fridgelySync';
import { supabase } from '../lib/supabase';
import {
  AppTheme,
  AuthUser,
  Ingredient,
  IngredientWithExpiry,
  MatchedRecipe,
  ShoppingItem,
  ThemeColors,
} from '../types/fridgely';

function createItemId(): string {
  return Crypto.randomUUID();
}

const STORAGE_KEYS = {
  USER: '@fridgely_user_v1',
  INVENTORY: '@fridgely_inventory_v1',
  SHOPPING: '@fridgely_shopping_v1',
  THEME: '@fridgely_theme_v2',
  ACCOUNTS: '@fridgely_accounts_v1',
};

const LIGHT_COLORS: ThemeColors = {
  background: '#FFFFFF',
  surface: '#F4F4F5',
  surfaceAlt: '#E4E4E7',
  text: '#111111',
  textSecondary: '#52525B',
  border: '#E4E4E7',
  primary: '#111111',
  primaryLight: '#E4E4E7',
  freshBg: '#F4F4F5',
  freshText: '#111111',
  soonBg: '#FEF3C7',
  soonText: '#92400E',
  expiredBg: '#FEE2E2',
  expiredText: '#991B1B',
};

const DARK_COLORS: ThemeColors = {
  background: '#121212',
  surface: '#1C1C1E',
  surfaceAlt: '#262629',
  text: '#FFFFFF',
  textSecondary: '#9E9E9E',
  border: '#2E2E32',
  primary: '#FFFFFF',
  primaryLight: '#262629',
  freshBg: '#1C1C1E',
  freshText: '#FFFFFF',
  soonBg: '#332A14',
  soonText: '#FBBF24',
  expiredBg: '#3B181A',
  expiredText: '#F87171',
};

const INITIAL_SHOPPING: ShoppingItem[] = [
  {
    id: 'shop-1',
    name: 'Greek Yogurt',
    amount: '200g',
    checked: false,
    fromRecipe: 'Berry Smoothie Bowl',
  },
  {
    id: 'shop-2',
    name: 'Cherry Tomatoes',
    amount: '150g',
    checked: false,
    fromRecipe: 'Garlic Butter Chicken & Greens',
  },
];

function computeDaysUntilExpiry(expiryDateISO: string): number {
  const parts = expiryDateISO.split('-').map(Number);
  const expiry =
    parts.length === 3
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date(expiryDateISO);

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(expiry.getFullYear(), expiry.getMonth(), expiry.getDate());

  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

function enrichIngredient(item: Ingredient): IngredientWithExpiry {
  const daysUntilExpiry = computeDaysUntilExpiry(item.expiryDate);
  let expiryStatus: IngredientWithExpiry['expiryStatus'] = 'fresh';

  if (daysUntilExpiry < 0) {
    expiryStatus = 'expired';
  } else if (daysUntilExpiry <= 3) {
    expiryStatus = 'soon';
  }

  return {
    ...item,
    daysUntilExpiry,
    expiryStatus,
  };
}

function normalizeName(value: string): string {
  return value.trim().toLowerCase();
}

interface AppContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  theme: AppTheme;
  isDark: boolean;
  colors: ThemeColors;
  ingredients: IngredientWithExpiry[];
  shoppingItems: ShoppingItem[];
  matchedRecipes: MatchedRecipe[];
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  continueDemoMode: () => Promise<void>;
  logout: () => Promise<void>;
  toggleTheme: () => Promise<void>;
  addIngredient: (item: Omit<Ingredient, 'id'>) => Promise<void>;
  updateIngredient: (id: string, item: Omit<Ingredient, 'id'>) => Promise<void>;
  deleteIngredient: (id: string) => Promise<void>;
  addShoppingItem: (name: string, amount: string, fromRecipe?: string) => Promise<void>;
  toggleShoppingItem: (id: string) => Promise<void>;
  deleteShoppingItem: (id: string) => Promise<void>;
  clearCheckedShoppingItems: () => Promise<void>;
  addMissingIngredientsToShopping: (
    missing: { name: string; amount: string }[],
    recipeTitle: string
  ) => Promise<number>;
  resetDemoData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [theme, setTheme] = useState<AppTheme>('dark');
  const [rawIngredients, setRawIngredients] = useState<Ingredient[]>(INITIAL_INGREDIENTS);
  const [shoppingItems, setShoppingItems] = useState<ShoppingItem[]>(INITIAL_SHOPPING);
  const isLoggingOutRef = useRef(false);

  const pullRemoteLists = useCallback(async (userId: string, isMounted?: () => boolean) => {
    const [remoteInv, remoteShop] = await Promise.all([
      fetchInventoryFromSupabase(userId),
      fetchShoppingFromSupabase(userId),
    ]);

    if (isMounted && !isMounted()) return;

    if (remoteInv) {
      setRawIngredients(remoteInv);
      await AsyncStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(remoteInv));
    }
    if (remoteShop) {
      setShoppingItems(remoteShop);
      await AsyncStorage.setItem(STORAGE_KEYS.SHOPPING, JSON.stringify(remoteShop));
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        supabase.auth.startAutoRefresh();
      } else {
        supabase.auth.stopAutoRefresh();
      }
    });

    async function loadPersistedState() {
      try {
        const [savedUser, savedInv, savedShop, savedTheme] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.USER),
          AsyncStorage.getItem(STORAGE_KEYS.INVENTORY),
          AsyncStorage.getItem(STORAGE_KEYS.SHOPPING),
          AsyncStorage.getItem(STORAGE_KEYS.THEME),
        ]);

        if (!mounted || isLoggingOutRef.current) return;

        let parsedUser: AuthUser | null = null;
        if (savedUser) {
          parsedUser = JSON.parse(savedUser) as AuthUser;
          setUser(parsedUser);
        }
        if (savedInv) {
          const parsedInv = JSON.parse(savedInv);
          if (Array.isArray(parsedInv)) {
            setRawIngredients(parsedInv);
          }
        }
        if (savedShop) {
          const parsedShop = JSON.parse(savedShop);
          if (Array.isArray(parsedShop)) {
            setShoppingItems(parsedShop);
          }
        }
        if (savedTheme === 'light' || savedTheme === 'dark') {
          setTheme(savedTheme);
        }

        const { data: sessionData } = await supabase.auth.getSession();
        const sessionUser = sessionData.session?.user;

        if (mounted && !isLoggingOutRef.current && sessionUser) {
          const displayName =
            (sessionUser.user_metadata?.full_name as string | undefined)?.trim() ||
            parsedUser?.fullName ||
            (sessionUser.email ?? 'chef')
              .split('@')[0]
              .replace(/[._-]+/g, ' ')
              .replace(/\b\w/g, (ch) => ch.toUpperCase());

          const restoredUser: AuthUser = {
            id: sessionUser.id,
            fullName: displayName,
            email: sessionUser.email ?? parsedUser?.email ?? '',
            isDemo: false,
          };

          setUser(restoredUser);
          await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(restoredUser));
          await pullRemoteLists(sessionUser.id, () => mounted && !isLoggingOutRef.current);
        }
      } catch {
        // Fallback to initial state if storage read fails
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;

        if (event === 'SIGNED_OUT') {
          setUser(null);
          await AsyncStorage.removeItem(STORAGE_KEYS.USER).catch(() => {});
          return;
        }

        if (isLoggingOutRef.current) return;

        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          const authUser = session?.user;
          if (!authUser) return;

          const currentRaw = await AsyncStorage.getItem(STORAGE_KEYS.USER);
          const currentUser = currentRaw ? (JSON.parse(currentRaw) as AuthUser) : null;

          const syncedUser: AuthUser = {
            id: authUser.id,
            fullName:
              (authUser.user_metadata?.full_name as string | undefined)?.trim() ||
              currentUser?.fullName ||
              'Fridgely Chef',
            email: authUser.email ?? currentUser?.email ?? '',
            isDemo: false,
          };

          setUser(syncedUser);
          await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(syncedUser));
        }
      }
    );

    loadPersistedState();

    return () => {
      mounted = false;
      appStateSub.remove();
      authListener.subscription.unsubscribe();
    };
  }, [pullRemoteLists]);

  const persistIngredients = useCallback(async (next: Ingredient[]) => {
    setRawIngredients(next);
    await AsyncStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(next));
  }, []);

  const persistShopping = useCallback(async (next: ShoppingItem[]) => {
    setShoppingItems(next);
    await AsyncStorage.setItem(STORAGE_KEYS.SHOPPING, JSON.stringify(next));
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const normalizedEmail = email.trim().toLowerCase();
      if (!password.trim()) {
        return { ok: false, error: 'Password is required.' };
      }

      isLoggingOutRef.current = false;

      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

        if (!error && data.user) {
          const displayName =
            (data.user.user_metadata?.full_name as string | undefined)?.trim() ||
            normalizedEmail
              .split('@')[0]
              .replace(/[._-]+/g, ' ')
              .replace(/\b\w/g, (ch) => ch.toUpperCase()) ||
            'Fridgely Chef';

          const loggedUser: AuthUser = {
            id: data.user.id,
            fullName: displayName,
            email: data.user.email ?? normalizedEmail,
            isDemo: false,
          };

          setUser(loggedUser);
          await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(loggedUser));
          await pullRemoteLists(data.user.id);
          return { ok: true };
        }

        const rawAccounts = await AsyncStorage.getItem(STORAGE_KEYS.ACCOUNTS);
        const accounts: { fullName: string; email: string; password: string }[] =
          rawAccounts ? JSON.parse(rawAccounts) : [];

        const matchedAccount = accounts.find(
          (acc) => normalizeName(acc.email) === normalizedEmail
        );

        if (matchedAccount && matchedAccount.password !== password) {
          return { ok: false, error: 'Incorrect password for this account.' };
        }

        if (!matchedAccount) {
          return { ok: false, error: error?.message || 'Invalid email or password.' };
        }

        const loggedUser: AuthUser = {
          id: `user-${normalizedEmail}`,
          fullName: matchedAccount.fullName,
          email: matchedAccount.email,
          isDemo: false,
        };

        setUser(loggedUser);
        await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(loggedUser));
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to sign in right now.' };
      }
    },
    [pullRemoteLists]
  );

  const register = useCallback(
    async (
      fullName: string,
      email: string,
      password: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const normalizedEmail = email.trim().toLowerCase();
      const trimmedName = fullName.trim();

      isLoggingOutRef.current = false;

      try {
        const rawAccounts = await AsyncStorage.getItem(STORAGE_KEYS.ACCOUNTS);
        const accounts: { fullName: string; email: string; password: string }[] =
          rawAccounts ? JSON.parse(rawAccounts) : [];

        const exists = accounts.some(
          (acc) => normalizeName(acc.email) === normalizedEmail
        );
        if (exists) {
          return { ok: false, error: 'An account with this email already exists.' };
        }

        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { data: { full_name: trimmedName } },
        });

        const nextAccounts = [
          ...accounts,
          { fullName: trimmedName, email: normalizedEmail, password },
        ];
        await AsyncStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(nextAccounts));

        if (error) {
          return { ok: false, error: error.message };
        }

        const createdUser: AuthUser = {
          id: data.user?.id ?? `user-${Date.now()}`,
          fullName: trimmedName,
          email: data.user?.email ?? normalizedEmail,
          isDemo: false,
        };

        setUser(createdUser);
        await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(createdUser));

        if (data.session && data.user) {
          await pullRemoteLists(data.user.id);
        }

        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not register account.' };
      }
    },
    [pullRemoteLists]
  );

  const continueDemoMode = useCallback(async () => {
    isLoggingOutRef.current = false;
    const demoUser: AuthUser = {
      id: 'demo-user-1',
      fullName: 'Syeda Yamna Batool',
      email: 'demo@fridgely.app',
      isDemo: true,
    };
    setUser(demoUser);
    await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(demoUser));
  }, []);

  const logout = useCallback(async () => {
    isLoggingOutRef.current = true;
    try {
      setUser(null);
      await AsyncStorage.removeItem(STORAGE_KEYS.USER).catch(() => {});
      await supabase.auth.signOut({ scope: 'local' }).catch(async () => {
        await supabase.auth.signOut().catch(() => {});
      });
    } finally {
      isLoggingOutRef.current = false;
    }
  }, []);

  const toggleTheme = useCallback(async () => {
    const next: AppTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    await AsyncStorage.setItem(STORAGE_KEYS.THEME, next);
  }, [theme]);

  const addIngredient = useCallback(
    async (item: Omit<Ingredient, 'id'>) => {
      const created: Ingredient = {
        ...item,
        id: createItemId(),
      };
      const next = [created, ...rawIngredients];
      await persistIngredients(next);

      const userId = await getAuthenticatedUserId();
      if (userId) {
        await upsertInventoryItemToSupabase(userId, created);
      }
    },
    [rawIngredients, persistIngredients]
  );

  const updateIngredient = useCallback(
    async (id: string, item: Omit<Ingredient, 'id'>) => {
      const updated: Ingredient = { ...item, id };
      const next = rawIngredients.map((entry) => (entry.id === id ? updated : entry));
      await persistIngredients(next);

      const userId = await getAuthenticatedUserId();
      if (userId) {
        await upsertInventoryItemToSupabase(userId, updated);
      }
    },
    [rawIngredients, persistIngredients]
  );

  const deleteIngredient = useCallback(
    async (id: string) => {
      const next = rawIngredients.filter((entry) => entry.id !== id);
      await persistIngredients(next);

      const userId = await getAuthenticatedUserId();
      if (userId) {
        await deleteInventoryItemFromSupabase(userId, id);
      }
    },
    [rawIngredients, persistIngredients]
  );

  const addShoppingItem = useCallback(
    async (name: string, amount: string, fromRecipe?: string) => {
      const cleanName = name.trim();
      if (!cleanName) return;

      const created: ShoppingItem = {
        id: createItemId(),
        name: cleanName,
        amount: amount.trim() || '1 unit',
        checked: false,
        fromRecipe,
      };
      const next = [created, ...shoppingItems];
      await persistShopping(next);

      const userId = await getAuthenticatedUserId();
      if (userId) {
        await upsertShoppingItemToSupabase(userId, created);
      }
    },
    [shoppingItems, persistShopping]
  );

  const toggleShoppingItem = useCallback(
    async (id: string) => {
      let toggled: ShoppingItem | undefined;
      const next = shoppingItems.map((item) => {
        if (item.id === id) {
          toggled = { ...item, checked: !item.checked };
          return toggled;
        }
        return item;
      });
      await persistShopping(next);

      const userId = await getAuthenticatedUserId();
      if (userId && toggled) {
        await upsertShoppingItemToSupabase(userId, toggled);
      }
    },
    [shoppingItems, persistShopping]
  );

  const deleteShoppingItem = useCallback(
    async (id: string) => {
      const next = shoppingItems.filter((item) => item.id !== id);
      await persistShopping(next);

      const userId = await getAuthenticatedUserId();
      if (userId) {
        await deleteShoppingItemFromSupabase(userId, id);
      }
    },
    [shoppingItems, persistShopping]
  );

  const clearCheckedShoppingItems = useCallback(async () => {
    const removedIds = shoppingItems.filter((item) => item.checked).map((item) => item.id);
    const next = shoppingItems.filter((item) => !item.checked);
    await persistShopping(next);

    const userId = await getAuthenticatedUserId();
    if (userId && removedIds.length > 0) {
      await Promise.all(
        removedIds.map((id) => deleteShoppingItemFromSupabase(userId, id))
      );
    }
  }, [shoppingItems, persistShopping]);

  const addMissingIngredientsToShopping = useCallback(
    async (
      missing: { name: string; amount: string }[],
      recipeTitle: string
    ): Promise<number> => {
      const existingNames = new Set(
        shoppingItems.filter((i) => !i.checked).map((i) => normalizeName(i.name))
      );

      const toAdd: ShoppingItem[] = [];
      for (const m of missing) {
        const key = normalizeName(m.name);
        if (!existingNames.has(key)) {
          existingNames.add(key);
          toAdd.push({
            id: createItemId(),
            name: m.name,
            amount: m.amount,
            checked: false,
            fromRecipe: recipeTitle,
          });
        }
      }

      if (toAdd.length > 0) {
        await persistShopping([...toAdd, ...shoppingItems]);
        const userId = await getAuthenticatedUserId();
        if (userId) {
          await Promise.all(
            toAdd.map((item) => upsertShoppingItemToSupabase(userId, item))
          );
        }
      }
      return toAdd.length;
    },
    [shoppingItems, persistShopping]
  );

  const resetDemoData = useCallback(async () => {
    await Promise.all([
      persistIngredients(INITIAL_INGREDIENTS),
      persistShopping(INITIAL_SHOPPING),
    ]);
  }, [persistIngredients, persistShopping]);

  const ingredients = useMemo(
    () =>
      rawIngredients
        .map(enrichIngredient)
        .sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry),
    [rawIngredients]
  );

  const matchedRecipes = useMemo<MatchedRecipe[]>(() => {
    const availableNames = ingredients
      .filter((i) => i.expiryStatus !== 'expired' && i.quantity > 0)
      .map((i) => normalizeName(i.name));

    return RECIPES.map((recipe) => {
      const matchedIngredients = recipe.ingredients.filter((req) => {
        const reqNorm = normalizeName(req.name);
        return availableNames.some(
          (avail) => avail.includes(reqNorm) || reqNorm.includes(avail)
        );
      });

      const missingIngredients = recipe.ingredients.filter(
        (req) => !matchedIngredients.some((m) => m.name === req.name)
      );

      const total = recipe.ingredients.length || 1;
      const matchPercentage = Math.round((matchedIngredients.length / total) * 100);

      return {
        ...recipe,
        matchPercentage,
        matchedIngredients,
        missingIngredients,
      };
    }).sort((a, b) => b.matchPercentage - a.matchPercentage);
  }, [ingredients]);

  const isDark = theme === 'dark';
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      theme,
      isDark,
      colors,
      ingredients,
      shoppingItems,
      matchedRecipes,
      login,
      register,
      continueDemoMode,
      logout,
      toggleTheme,
      addIngredient,
      updateIngredient,
      deleteIngredient,
      addShoppingItem,
      toggleShoppingItem,
      deleteShoppingItem,
      clearCheckedShoppingItems,
      addMissingIngredientsToShopping,
      resetDemoData,
    }),
    [
      user,
      isLoading,
      theme,
      isDark,
      colors,
      ingredients,
      shoppingItems,
      matchedRecipes,
      login,
      register,
      continueDemoMode,
      logout,
      toggleTheme,
      addIngredient,
      updateIngredient,
      deleteIngredient,
      addShoppingItem,
      toggleShoppingItem,
      deleteShoppingItem,
      clearCheckedShoppingItems,
      addMissingIngredientsToShopping,
      resetDemoData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside an AppProvider');
  }
  return ctx;
}