import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';

type RecipeIngredientItem =
  | string
  | {
      name?: string;
      ingredientName?: string;
      amount?: string | number;
      quantity?: string | number;
      unit?: string;
    };

type RecipeRecord = {
  id: string;
  title: string;
  mealType?: string;
  category?: string;
  prepTimeMinutes?: number;
  cookTimeMinutes?: number;
  calories?: number;
  matchPercentage?: number;
  ingredients?: RecipeIngredientItem[];
  requiredIngredients?: RecipeIngredientItem[];
  steps?: string[];
  instructions?: string[];
};

function getIngredientLabel(entry: RecipeIngredientItem): string {
  if (typeof entry === 'string') return entry;
  return entry.name || entry.ingredientName || '';
}

function getIngredientAmount(entry: RecipeIngredientItem): string {
  if (typeof entry === 'string') return '1';
  const amt = entry.amount ?? entry.quantity ?? 1;
  return String(amt);
}

function getIngredientUnit(entry: RecipeIngredientItem): string {
  if (typeof entry === 'string') return 'pcs';
  return entry.unit || 'pcs';
}

export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const app = useApp();
  const { colors, ingredients, matchedRecipes } = app;

  const addShoppingItemFn = app.addShoppingItem as (
    name: string,
    amount?: string,
    unit?: string,
    recipeTag?: string
  ) => Promise<void> | void;

  const allRecipes = ((app as unknown as { recipes?: RecipeRecord[] }).recipes ??
    (matchedRecipes as unknown as RecipeRecord[]) ??
    []) as RecipeRecord[];

  const recipe = useMemo(() => {
    const found = allRecipes.find((r) => String(r.id) === String(id));
    if (found) return found;
    if (allRecipes.length > 0) return allRecipes[0];

    return {
      id: 'chicken-karahi',
      title: 'Chicken Karahi',
      mealType: 'Dinner',
      prepTimeMinutes: 40,
      calories: 520,
      matchPercentage: 78,
      ingredients: [
        'Chicken',
        'Tomatoes',
        'Onion',
        'Garlic',
        'Salt',
        'Green chilies',
        'Ginger',
      ],
      steps: [
        'Heat oil in a pan and fry sliced onions until golden.',
        'Add ginger-garlic paste and cook for one minute.',
        'Add chicken pieces and sear on high heat for 5 minutes.',
        'Stir in chopped tomatoes, salt and spices; cover and cook for 20 minutes.',
        'Add green chilies, cook until the oil separates, then serve hot.',
      ],
    };
  }, [allRecipes, id]);

  const rawRecipeIngredients =
    recipe.ingredients ?? recipe.requiredIngredients ?? [];

  const availableNames = useMemo(() => {
    const invNames = ingredients.map((i) => i.name.trim().toLowerCase());
    return rawRecipeIngredients
      .map(getIngredientLabel)
      .filter(Boolean)
      .filter((ingName) => {
        const lower = ingName.trim().toLowerCase();
        return invNames.some(
          (inv) => inv.includes(lower) || lower.includes(inv)
        );
      });
  }, [ingredients, rawRecipeIngredients]);

  const missingItems = useMemo(() => {
    const invNames = ingredients.map((i) => i.name.trim().toLowerCase());
    return rawRecipeIngredients.filter((entry) => {
      const label = getIngredientLabel(entry).trim().toLowerCase();
      if (!label) return false;
      const isAvail = invNames.some(
        (inv) => inv.includes(label) || label.includes(inv)
      );
      return !isAvail;
    });
  }, [ingredients, rawRecipeIngredients]);

  const matchPercent = useMemo(() => {
    if (typeof recipe.matchPercentage === 'number') {
      return recipe.matchPercentage;
    }
    const total = rawRecipeIngredients.length;
    if (!total) return 78;
    return Math.round((availableNames.length / total) * 100);
  }, [recipe.matchPercentage, rawRecipeIngredients.length, availableNames.length]);

  const cookingSteps = recipe.steps ?? recipe.instructions ?? [];
  const totalMinutes =
    (recipe.prepTimeMinutes ?? 0) + (recipe.cookTimeMinutes ?? 0) || 40;
  const mealLabel = recipe.mealType || recipe.category || 'Dinner';
  const calorieLabel = recipe.calories ?? 520;

  async function handleAddMissingToShoppingList() {
    if (missingItems.length === 0) {
      Alert.alert(
        'All Ingredients Ready',
        `You already have all ingredients for ${recipe.title}!`
      );
      return;
    }

    for (const item of missingItems) {
      const label = getIngredientLabel(item);
      if (label) {
        await addShoppingItemFn(
          label,
          getIngredientAmount(item),
          getIngredientUnit(item),
          recipe.title
        );
      }
    }

    Alert.alert(
      'Added to Shopping List',
      `${missingItems.length} missing ingredient(s) added for ${recipe.title}.`
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          style={[
            styles.backBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={16} color={colors.text} />
          <Text style={[styles.backText, { color: colors.text }]}>Back</Text>
        </TouchableOpacity>

        <View
          style={[
            styles.heroBanner,
            { backgroundColor: colors.primaryLight, borderColor: colors.border },
          ]}
        >
          <View style={styles.steamRow}>
            <Text style={[styles.steam, { color: colors.primary }]}>)</Text>
            <Text style={[styles.steam, { color: colors.primary }]}>)</Text>
            <Text style={[styles.steam, { color: colors.primary }]}>)</Text>
          </View>
          <View style={[styles.panBody, { backgroundColor: '#8B3A1E' }]}>
            <View style={styles.panHandleLeft} />
            <View style={styles.panHandleRight} />
            <View style={styles.panToppings}>
              <View style={[styles.dot, { backgroundColor: '#F59E0B' }]} />
              <View style={[styles.dot, { backgroundColor: '#EF4444' }]} />
              <View style={[styles.dot, { backgroundColor: '#16A34A' }]} />
            </View>
          </View>
        </View>

        <View style={styles.titleBlock}>
          <Text style={[styles.title, { color: colors.text }]}>{recipe.title}</Text>
          <Text style={[styles.metaText, { color: colors.textSecondary }]}>
            {mealLabel} · {totalMinutes} min · {calorieLabel} kcal
          </Text>
        </View>

        <View
          style={[
            styles.matchCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.matchHeader}>
            <Text style={[styles.matchLabel, { color: colors.text }]}>
              Ingredient match
            </Text>
            <View
              style={[styles.matchPill, { backgroundColor: colors.primaryLight }]}
            >
              <Text style={[styles.matchPercentText, { color: colors.primary }]}>
                {matchPercent}%
              </Text>
            </View>
          </View>

          <View
            style={[styles.progressTrack, { backgroundColor: colors.surfaceAlt }]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(100, Math.max(0, matchPercent))}%`,
                  backgroundColor: colors.primary,
                },
              ]}
            />
          </View>
        </View>

        <View style={styles.sectionGroup}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Available ({availableNames.length})
          </Text>
          <View style={styles.chipsWrap}>
            {availableNames.length === 0 ? (
              <Text style={[styles.emptyHint, { color: colors.textSecondary }]}>
                No matching items in inventory yet.
              </Text>
            ) : (
              availableNames.map((ing) => (
                <View
                  key={ing}
                  style={[
                    styles.availableChip,
                    { backgroundColor: colors.freshBg },
                  ]}
                >
                  <Text
                    style={[styles.availableChipText, { color: colors.freshText }]}
                  >
                    ✓ {ing}
                  </Text>
                </View>
              ))
            )}
          </View>
        </View>

        <View style={styles.sectionGroup}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Missing ({missingItems.length})
          </Text>
          <View style={styles.chipsWrap}>
            {missingItems.length === 0 ? (
              <Text style={[styles.emptyHint, { color: colors.textSecondary }]}>
                Nothing missing!
              </Text>
            ) : (
              missingItems.map((entry, idx) => {
                const label = getIngredientLabel(entry);
                return (
                  <View
                    key={`${label}-${idx}`}
                    style={[styles.missingChip, { backgroundColor: colors.soonBg }]}
                  >
                    <Text style={[styles.missingChipText, { color: colors.soonText }]}>
                      {label}
                    </Text>
                  </View>
                );
              })
            )}
          </View>
        </View>

        <View style={styles.sectionGroup}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Cooking Steps
          </Text>
          <View
            style={[
              styles.stepsCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {cookingSteps.map((step, index) => (
              <View key={`${index}-${step}`} style={styles.stepRow}>
                <View
                  style={[styles.stepBadge, { backgroundColor: colors.primary }]}
                >
                  <Text style={styles.stepBadgeText}>{index + 1}</Text>
                </View>
                <Text style={[styles.stepText, { color: colors.text }]}>{step}</Text>
              </View>
            ))}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.ctaButton, { backgroundColor: colors.primary }]}
          onPress={() => {
            void handleAddMissingToShoppingList();
          }}
        >
          <Text style={styles.ctaButtonText}>
            Add Missing Ingredients to Shopping List
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 16, gap: 14, paddingBottom: 36 },
  backBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  backText: { fontSize: 13, fontWeight: '600' },
  heroBanner: {
    height: 170,
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  steamRow: { flexDirection: 'row', gap: 18, marginBottom: 4 },
  steam: { fontSize: 16, fontWeight: '700' },
  panBody: {
    width: 140,
    height: 54,
    borderBottomLeftRadius: 54,
    borderBottomRightRadius: 54,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  panHandleLeft: {
    position: 'absolute',
    left: -24,
    top: 4,
    width: 26,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4A2511',
  },
  panHandleRight: {
    position: 'absolute',
    right: -24,
    top: 4,
    width: 26,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4A2511',
  },
  panToppings: { flexDirection: 'row', gap: 12 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  titleBlock: { gap: 4 },
  title: { fontSize: 24, fontWeight: '800' },
  metaText: { fontSize: 13, fontWeight: '500' },
  matchCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  matchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  matchLabel: { fontSize: 15, fontWeight: '700' },
  matchPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  matchPercentText: { fontSize: 12, fontWeight: '800' },
  progressTrack: {
    height: 10,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  sectionGroup: { gap: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  availableChip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  availableChipText: { fontSize: 13, fontWeight: '700' },
  missingChip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  missingChipText: { fontSize: 13, fontWeight: '700' },
  emptyHint: { fontSize: 13 },
  stepsCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 14,
  },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 1,
  },
  stepBadgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  stepText: { flex: 1, fontSize: 14, lineHeight: 20 },
  ctaButton: {
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 4,
  },
  ctaButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});