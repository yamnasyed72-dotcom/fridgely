export type StorageCategory = 'Fridge' | 'Freezer' | 'Pantry';

export type ExpiryStatus = 'fresh' | 'soon' | 'expired';

export type AppTheme = 'light' | 'dark';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  isDemo?: boolean;
}

export interface Ingredient {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  category: StorageCategory;
  purchaseDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
}

export interface IngredientWithExpiry extends Ingredient {
  daysUntilExpiry: number;
  expiryStatus: ExpiryStatus;
}

export interface RecipeIngredient {
  name: string;
  amount: string;
}

export interface Recipe {
  id: string;
  title: string;
  category: string;
  prepTimeMinutes: number;
  calories: number;
  imageUrl: string;
  ingredients: RecipeIngredient[];
  instructions: string[];
}

export interface MatchedRecipe extends Recipe {
  matchPercentage: number;
  matchedIngredients: RecipeIngredient[];
  missingIngredients: RecipeIngredient[];
}

export interface ShoppingItem {
  id: string;
  name: string;
  amount: string;
  checked: boolean;
  fromRecipe?: string;
}

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textSecondary: string;
  border: string;
  primary: string;
  primaryLight: string;
  freshBg: string;
  freshText: string;
  soonBg: string;
  soonText: string;
  expiredBg: string;
  expiredText: string;
}