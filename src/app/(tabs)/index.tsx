import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../../context/AppContext';

export default function HomeScreen() {
  const { user, colors, isDark, ingredients, matchedRecipes, shoppingItems } = useApp();

  const firstName = user?.fullName?.split(' ')[0] || 'Chef';
  const onPrimaryText = isDark ? '#121212' : '#FFFFFF';

  const freshCount = ingredients.filter((i) => i.expiryStatus === 'fresh').length;
  const soonCount = ingredients.filter((i) => i.expiryStatus === 'soon').length;
  const expiredCount = ingredients.filter((i) => i.expiryStatus === 'expired').length;
  const attentionCount = expiredCount + soonCount;

  const expiringSoonItems = ingredients
    .filter((i) => i.expiryStatus === 'soon')
    .slice(0, 3);

  const topRecipe = matchedRecipes[0] ?? null;
  const pendingShoppingCount = shoppingItems.filter((i) => !i.checked).length;

  function goToTab(routePath: '/inventory' | '/recipes' | '/shopping' | '/profile') {
    router.push(routePath as never);
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.name, { color: colors.text }]}>
              Hi, {firstName}
            </Text>
            <Text style={[styles.greeting, { color: colors.textSecondary }]}>
              Today&apos;s fridge status
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => goToTab('/profile')}
            style={[
              styles.profileBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="person-outline" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* 2. Hero Status Card */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => goToTab('/inventory')}
          style={[
            styles.heroCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.heroLeft}>
            <Text style={[styles.heroNumber, { color: colors.text }]}>
              {attentionCount}
            </Text>
            <Text style={[styles.heroLabel, { color: colors.text }]}>
              {attentionCount === 1
                ? 'item needs attention'
                : 'items need attention'}
            </Text>
            <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
              {expiredCount} expired · {soonCount} expiring soon
            </Text>
          </View>

          <View
            style={[
              styles.freshPill,
              { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.freshNum, { color: colors.text }]}>
              {freshCount}
            </Text>
            <Text style={[styles.freshLabel, { color: colors.textSecondary }]}>
              Fresh
            </Text>
          </View>
        </TouchableOpacity>

        {/* 3. Quick Actions */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            onPress={() => goToTab('/inventory')}
            style={[
              styles.actionCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="add-circle-outline" size={22} color={colors.primary} />
            <Text style={[styles.actionText, { color: colors.text }]}>
              Add item
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => goToTab('/recipes')}
            style={[
              styles.actionCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="restaurant-outline" size={22} color={colors.primary} />
            <Text style={[styles.actionText, { color: colors.text }]}>
              Recipes
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => goToTab('/shopping')}
            style={[
              styles.actionCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="cart-outline" size={22} color={colors.primary} />
            <Text style={[styles.actionText, { color: colors.text }]}>
              Shopping
            </Text>
            {pendingShoppingCount > 0 ? (
              <View style={[styles.countBadge, { backgroundColor: colors.primary }]}>
                <Text style={[styles.countBadgeText, { color: onPrimaryText }]}>
                  {pendingShoppingCount}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>

        {/* 4. Expiring Soon */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Expiring soon
          </Text>
          <TouchableOpacity onPress={() => goToTab('/inventory')}>
            <Text style={[styles.linkText, { color: colors.textSecondary }]}>
              See all
            </Text>
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.listCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {expiringSoonItems.length === 0 ? (
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No items expiring within 3 days.
            </Text>
          ) : (
            expiringSoonItems.map((item, idx) => (
              <View
                key={item.id}
                style={[
                  styles.itemRow,
                  idx < expiringSoonItems.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                  },
                ]}
              >
                <View>
                  <Text style={[styles.itemTitle, { color: colors.text }]}>
                    {item.name}
                  </Text>
                  <Text style={[styles.itemSub, { color: colors.textSecondary }]}>
                    {item.quantity} {item.unit} · {item.category}
                  </Text>
                </View>
                <View style={[styles.pill, { backgroundColor: colors.soonBg }]}>
                  <Text style={[styles.pillText, { color: colors.soonText }]}>
                    {item.daysUntilExpiry === 0
                      ? 'Today'
                      : `${item.daysUntilExpiry}d left`}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* 5. Recipe for today */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Recipe for today
          </Text>
        </View>

        {topRecipe ? (
          <TouchableOpacity
            onPress={() => goToTab('/recipes')}
            style={[
              styles.recipeCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.recipeInfo}>
              <Text style={[styles.itemTitle, { color: colors.text }]}>
                {topRecipe.title}
              </Text>
              <Text style={[styles.itemSub, { color: colors.textSecondary }]}>
                {topRecipe.prepTimeMinutes} min · {topRecipe.calories} kcal ·{' '}
                {topRecipe.matchPercentage}% match
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.primary} />
          </TouchableOpacity>
        ) : (
          <View
            style={[
              styles.recipeCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Add ingredients to see recipe suggestions.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 18, paddingBottom: 32 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  name: { fontSize: 24, fontWeight: '800', letterSpacing: -0.3 },
  greeting: { fontSize: 13.5, marginTop: 2 },
  profileBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    marginBottom: 16,
  },
  heroLeft: { flex: 1, paddingRight: 12 },
  heroNumber: { fontSize: 42, fontWeight: '800', lineHeight: 46 },
  heroLabel: { fontSize: 15, fontWeight: '700', marginTop: 2 },
  heroSub: { fontSize: 12.5, marginTop: 4 },
  freshPill: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: 'center',
    minWidth: 74,
  },
  freshNum: { fontSize: 22, fontWeight: '800' },
  freshLabel: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 22,
  },
  actionCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    position: 'relative',
  },
  actionText: { fontSize: 13, fontWeight: '600' },
  countBadge: {
    position: 'absolute',
    top: 8,
    right: 10,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  countBadgeText: { fontSize: 10.5, fontWeight: '700' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700' },
  linkText: { fontSize: 13.5, fontWeight: '600' },
  listCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    marginBottom: 22,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  itemTitle: { fontSize: 15, fontWeight: '700' },
  itemSub: { fontSize: 12.5, marginTop: 2 },
  pill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  pillText: { fontSize: 12, fontWeight: '700' },
  recipeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  recipeInfo: { flex: 1, paddingRight: 10 },
  emptyText: { fontSize: 13, paddingVertical: 14 },
});