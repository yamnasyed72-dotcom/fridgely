import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../../context/AppContext';

type RecipeCardItem = {
  id: string;
  title: string;
  mealType?: string;
  category?: string;
  prepTimeMinutes?: number;
  cookTimeMinutes?: number;
  calories?: number;
  matchPercentage: number;
  missingIngredients?: string[];
};

export default function RecipesScreen() {
  const app = useApp();
  const { colors, matchedRecipes } = app;
  const onPrimaryColor =
    (colors as { onPrimary?: string }).onPrimary ?? '#111111';

  const addShoppingItemFn = app.addShoppingItem as (
    name: string,
    amount?: string,
    unit?: string,
    recipeTag?: string
  ) => Promise<void> | void;

  const [onlyHighMatch, setOnlyHighMatch] = useState(false);

  const recipesList = (matchedRecipes ?? []) as unknown as RecipeCardItem[];

  const visibleRecipes = useMemo(() => {
    if (!onlyHighMatch) return recipesList;
    return recipesList.filter((r) => (r.matchPercentage ?? 0) >= 70);
  }, [recipesList, onlyHighMatch]);

  function openRecipeDetail(recipeId: string) {
    router.push({
      pathname: '/recipe-detail' as never,
      params: { id: recipeId } as never,
    });
  }

  async function handleQuickAddMissing(recipe: RecipeCardItem) {
    const missing = recipe.missingIngredients ?? [];
    if (missing.length === 0) {
      Alert.alert('Ready to Cook', `No missing ingredients for ${recipe.title}.`);
      return;
    }

    for (const ing of missing) {
      await addShoppingItemFn(ing, '1', 'pcs', recipe.title);
    }

    Alert.alert(
      'Added to Shopping List',
      `${missing.length} missing item(s) added for ${recipe.title}.`
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: colors.text }]}>Recipes</Text>
          <View style={styles.filterRow}>
            <TouchableOpacity
              onPress={() => setOnlyHighMatch(false)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: !onlyHighMatch ? colors.primary : colors.surface,
                  borderColor: !onlyHighMatch ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: !onlyHighMatch ? onPrimaryColor : colors.text },
                ]}
              >
                All
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setOnlyHighMatch(true)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: onlyHighMatch ? colors.primary : colors.surface,
                  borderColor: onlyHighMatch ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: onlyHighMatch ? onPrimaryColor : colors.text },
                ]}
              >
                70%+ Match
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {visibleRecipes.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No recipes found for this filter.
            </Text>
          </View>
        ) : (
          visibleRecipes.map((recipe) => {
            const totalMin =
              (recipe.prepTimeMinutes ?? 0) + (recipe.cookTimeMinutes ?? 0) || 25;
            const meal = recipe.mealType || recipe.category || 'Meal';

            return (
              <TouchableOpacity
                key={recipe.id}
                activeOpacity={0.85}
                onPress={() => openRecipeDetail(recipe.id)}
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.cardTop}>
                  <View style={styles.cardMain}>
                    <Text style={[styles.recipeTitle, { color: colors.text }]}>
                      {recipe.title}
                    </Text>
                    <Text style={[styles.recipeMeta, { color: colors.textSecondary }]}>
                      {meal} · {totalMin} min · {recipe.calories ?? 400} kcal
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.matchBadge,
                      { backgroundColor: colors.primaryLight },
                    ]}
                  >
                    <Text style={[styles.matchText, { color: colors.primary }]}>
                      {recipe.matchPercentage}% match
                    </Text>
                  </View>
                </View>

                <View style={styles.cardFooter}>
                  <TouchableOpacity
                    style={[styles.detailBtn, { backgroundColor: colors.surfaceAlt }]}
                    onPress={() => openRecipeDetail(recipe.id)}
                  >
                    <Text style={[styles.detailBtnText, { color: colors.text }]}>
                      View Steps & Ingredients
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={15}
                      color={colors.text}
                    />
                  </TouchableOpacity>

                  {(recipe.missingIngredients?.length ?? 0) > 0 && (
                    <TouchableOpacity
                      style={[
                        styles.shopBtn,
                        { backgroundColor: colors.primaryLight },
                      ]}
                      onPress={() => {
                        void handleQuickAddMissing(recipe);
                      }}
                    >
                      <Ionicons
                        name="cart-outline"
                        size={15}
                        color={colors.primary}
                      />
                      <Text style={[styles.shopBtnText, { color: colors.primary }]}>
                        + Missing
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  title: { fontSize: 24, fontWeight: '800' },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  filterText: { fontSize: 12, fontWeight: '700' },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
  },
  emptyText: { fontSize: 14 },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  cardMain: { flex: 1 },
  recipeTitle: { fontSize: 17, fontWeight: '800' },
  recipeMeta: { fontSize: 12, marginTop: 3 },
  matchBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  matchText: { fontSize: 12, fontWeight: '800' },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  detailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  detailBtnText: { fontSize: 12, fontWeight: '700' },
  shopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  shopBtnText: { fontSize: 12, fontWeight: '700' },
});