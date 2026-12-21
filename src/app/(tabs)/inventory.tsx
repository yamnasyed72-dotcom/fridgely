import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../../context/AppContext';
import { Ingredient, StorageCategory } from '../../types/fridgely';

const CATEGORIES: ('All' | StorageCategory)[] = [
  'All',
  'Fridge',
  'Freezer',
  'Pantry',
];

function formatOffsetDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function validateIngredient(params: {
  name: string;
  quantity: number;
  unit: string;
  expiryDate: string;
}): { valid: boolean; error?: string } {
  if (!params.name.trim()) {
    return { valid: false, error: 'Please enter an ingredient name.' };
  }
  if (!Number.isFinite(params.quantity) || params.quantity <= 0) {
    return { valid: false, error: 'Quantity must be greater than 0.' };
  }
  if (!params.unit.trim()) {
    return { valid: false, error: 'Please enter a unit (e.g., pcs, g, ml).' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(params.expiryDate.trim())) {
    return { valid: false, error: 'Expiry date must be YYYY-MM-DD.' };
  }
  return { valid: true };
}

export default function InventoryScreen() {
  const {
    colors,
    ingredients,
    addIngredient,
    updateIngredient,
    deleteIngredient,
    addShoppingItem,
  } = useApp();

  const onPrimaryColor =
    (colors as { onPrimary?: string }).onPrimary ?? '#111111';

  const [selectedCategory, setSelectedCategory] = useState<'All' | StorageCategory>('All');
  const [searchText, setSearchText] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<Ingredient | null>(null);

  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('pcs');
  const [category, setCategory] = useState<StorageCategory>('Fridge');
  const [expiryDate, setExpiryDate] = useState(formatOffsetDate(3));
  const [errorMsg, setErrorMsg] = useState('');

  const filteredItems = useMemo(() => {
    return ingredients.filter((item) => {
      const matchesCat =
        selectedCategory === 'All' || item.category === selectedCategory;
      const matchesQuery =
        !searchText.trim() ||
        item.name.toLowerCase().includes(searchText.trim().toLowerCase());
      return matchesCat && matchesQuery;
    });
  }, [ingredients, selectedCategory, searchText]);

  function openAddModal() {
    setEditingItem(null);
    setName('');
    setQuantity('1');
    setUnit('pcs');
    setCategory('Fridge');
    setExpiryDate(formatOffsetDate(3));
    setErrorMsg('');
    setModalVisible(true);
  }

  function openEditModal(item: Ingredient) {
    setEditingItem(item);
    setName(item.name);
    setQuantity(String(item.quantity));
    setUnit(item.unit);
    setCategory(item.category);
    setExpiryDate(item.expiryDate);
    setErrorMsg('');
    setModalVisible(true);
  }

  async function handleSave() {
    const parsedQty = Number(quantity);
    const check = validateIngredient({
      name,
      quantity: parsedQty,
      unit,
      expiryDate,
    });

    if (!check.valid) {
      setErrorMsg(check.error || 'Please check ingredient fields.');
      return;
    }

    const payload: Omit<Ingredient, 'id'> = {
      name: name.trim(),
      quantity: parsedQty,
      unit: unit.trim() || 'pcs',
      category,
      purchaseDate: editingItem?.purchaseDate || formatOffsetDate(0),
      expiryDate: expiryDate.trim(),
    };

    if (editingItem) {
      await updateIngredient(editingItem.id, payload);
    } else {
      await addIngredient(payload);
    }

    setModalVisible(false);
  }

  function handleDelete(item: Ingredient) {
    Alert.alert(
      'Delete Ingredient',
      `Remove "${item.name}" from inventory?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void deleteIngredient(item.id);
          },
        },
      ]
    );
  }

  async function openExternalUrl(url: string) {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Unable to Open Link', 'Please check your internet connection.');
    }
  }

  function handleOrderOnline(itemName: string) {
    const query = encodeURIComponent(itemName);
    const pandamartUrl = `https://www.foodpanda.pk/groceries?q=${query}`;
    const googleOrderUrl = `https://www.google.com/search?q=buy+${query}+online+grocery`;

    Alert.alert(
      `Reorder "${itemName}"`,
      'Choose where you want to order or save this item:',
      [
        {
          text: 'Foodpanda / Pandamart',
          onPress: () => {
            void openExternalUrl(pandamartUrl);
          },
        },
        {
          text: 'Search Online Stores',
          onPress: () => {
            void openExternalUrl(googleOrderUrl);
          },
        },
        {
          text: 'Add to Shopping List',
          onPress: () => {
            void addShoppingItem(itemName, '1', 'pcs');
            Alert.alert('Added', `"${itemName}" added to your Shopping List.`);
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  }

  function handleFindNearbyRoute(itemName: string) {
    const searchQuery = encodeURIComponent(
      `grocery store supermarket ${itemName} near me`
    );
    const mapsRouteUrl = `https://www.google.com/maps/search/?api=1&query=${searchQuery}`;
    void openExternalUrl(mapsRouteUrl);
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.topHeader}>
        <Text style={[styles.title, { color: colors.text }]}>Inventory</Text>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
          onPress={openAddModal}
        >
          <Ionicons name="add" size={20} color={onPrimaryColor} />
          <Text style={[styles.addBtnText, { color: onPrimaryColor }]}>Add Item</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Search ingredients..."
            placeholderTextColor={colors.textSecondary}
            style={[styles.searchInput, { color: colors.text }]}
          />
        </View>
      </View>

      <View style={styles.chipsWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.chipText,
                    { color: active ? onPrimaryColor : colors.text },
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.listContent}>
        {filteredItems.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No matching ingredients found.
            </Text>
          </View>
        ) : (
          filteredItems.map((item) => {
            const isExpired = item.expiryStatus === 'expired';
            const badgeBg = isExpired
              ? colors.expiredBg
              : item.expiryStatus === 'soon'
                ? colors.soonBg
                : colors.freshBg;
            const badgeFg = isExpired
              ? colors.expiredText
              : item.expiryStatus === 'soon'
                ? colors.soonText
                : colors.freshText;
            const statusLabel = isExpired
              ? `Expired (${Math.abs(item.daysUntilExpiry)}d ago)`
              : item.daysUntilExpiry === 0
                ? 'Expires Today'
                : `${item.daysUntilExpiry}d left`;

            return (
              <View
                key={item.id}
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.cardTop}>
                  <View style={styles.cardMain}>
                    <Text style={[styles.itemName, { color: colors.text }]}>
                      {item.name}
                    </Text>
                    <Text style={[styles.itemMeta, { color: colors.textSecondary }]}>
                      {item.quantity} {item.unit} • {item.category} • Exp: {item.expiryDate}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: badgeBg }]}>
                    <Text style={[styles.statusText, { color: badgeFg }]}>
                      {statusLabel}
                    </Text>
                  </View>
                </View>

                {isExpired && (
                  <View
                    style={[
                      styles.restockBanner,
                      {
                        backgroundColor: colors.surfaceAlt,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.restockHint, { color: colors.textSecondary }]}>
                      Item expired — restock quickly:
                    </Text>
                    <View style={styles.restockRow}>
                      <TouchableOpacity
                        style={[styles.orderBtn, { backgroundColor: colors.primary }]}
                        onPress={() => handleOrderOnline(item.name)}
                      >
                        <Ionicons
                          name="bag-handle-outline"
                          size={15}
                          color={onPrimaryColor}
                        />
                        <Text style={[styles.orderBtnText, { color: onPrimaryColor }]}>
                          Order Online
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.routeBtn,
                          {
                            backgroundColor: colors.primaryLight,
                            borderColor: colors.primary,
                          },
                        ]}
                        onPress={() => handleFindNearbyRoute(item.name)}
                      >
                        <Ionicons name="navigate-outline" size={15} color={colors.primary} />
                        <Text style={[styles.routeBtnText, { color: colors.primary }]}>
                          Nearby Store Route
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.surfaceAlt }]}
                    onPress={() => openEditModal(item)}
                  >
                    <Ionicons name="pencil" size={15} color={colors.text} />
                    <Text style={[styles.actionText, { color: colors.text }]}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.expiredBg }]}
                    onPress={() => handleDelete(item)}
                  >
                    <Ionicons name="trash" size={15} color={colors.expiredText} />
                    <Text style={[styles.actionText, { color: colors.expiredText }]}>
                      Delete
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {editingItem ? 'Edit Ingredient' : 'Add Ingredient'}
            </Text>

            {errorMsg ? (
              <Text style={[styles.errorText, { color: colors.expiredText }]}>
                {errorMsg}
              </Text>
            ) : null}

            <Text style={[styles.label, { color: colors.textSecondary }]}>Name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g., Tomatoes"
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.input,
                {
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: colors.background,
                },
              ]}
            />

            <View style={styles.twoCol}>
              <View style={styles.colField}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  Quantity
                </Text>
                <TextInput
                  value={quantity}
                  onChangeText={setQuantity}
                  keyboardType="numeric"
                  style={[
                    styles.input,
                    {
                      color: colors.text,
                      borderColor: colors.border,
                      backgroundColor: colors.background,
                    },
                  ]}
                />
              </View>
              <View style={styles.colField}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Unit</Text>
                <TextInput
                  value={unit}
                  onChangeText={setUnit}
                  placeholder="pcs, g, ml"
                  placeholderTextColor={colors.textSecondary}
                  style={[
                    styles.input,
                    {
                      color: colors.text,
                      borderColor: colors.border,
                      backgroundColor: colors.background,
                    },
                  ]}
                />
              </View>
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>Storage</Text>
            <View style={styles.storageRow}>
              {(['Fridge', 'Freezer', 'Pantry'] as StorageCategory[]).map((st) => {
                const selected = category === st;
                return (
                  <TouchableOpacity
                    key={st}
                    onPress={() => setCategory(st)}
                    style={[
                      styles.storageOption,
                      {
                        backgroundColor: selected ? colors.primary : colors.background,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: selected ? onPrimaryColor : colors.text,
                        fontWeight: '600',
                        fontSize: 13,
                      }}
                    >
                      {st}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Expiry Date (YYYY-MM-DD)
            </Text>
            <TextInput
              value={expiryDate}
              onChangeText={setExpiryDate}
              placeholder="2026-11-26"
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.input,
                {
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: colors.background,
                },
              ]}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.cancelBtn, { borderColor: colors.border }]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={{ color: colors.text, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: colors.primary }]}
                onPress={handleSave}
              >
                <Text style={{ color: onPrimaryColor, fontWeight: '700' }}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
  },
  title: { fontSize: 24, fontWeight: '800' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  addBtnText: { fontWeight: '700', fontSize: 13 },
  searchWrap: { paddingHorizontal: 16, marginBottom: 8 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: { flex: 1, fontSize: 14 },
  chipsWrap: { minHeight: 46, justifyContent: 'center', marginBottom: 6 },
  chipsRow: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
    paddingVertical: 4,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipText: { fontSize: 13, fontWeight: '600', lineHeight: 16 },
  listContent: { paddingHorizontal: 16, gap: 10, paddingBottom: 28 },
  emptyCard: { borderRadius: 14, borderWidth: 1, padding: 20, alignItems: 'center' },
  emptyText: { fontSize: 14 },
  card: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 10 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  cardMain: { flex: 1 },
  itemName: { fontSize: 16, fontWeight: '700' },
  itemMeta: { fontSize: 12, marginTop: 3 },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusText: { fontSize: 11, fontWeight: '700' },
  restockBanner: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 8,
  },
  restockHint: { fontSize: 12, fontWeight: '600' },
  restockRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  orderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  orderBtnText: { fontSize: 12, fontWeight: '700' },
  routeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  routeBtnText: { fontSize: 12, fontWeight: '700' },
  actionsRow: { flexDirection: 'row', gap: 10 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  actionText: { fontSize: 12, fontWeight: '600' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 8 },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 4 },
  errorText: { fontSize: 12, fontWeight: '600' },
  label: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
    fontSize: 14,
  },
  twoCol: { flexDirection: 'row', gap: 10 },
  colField: { flex: 1 },
  storageRow: { flexDirection: 'row', gap: 8 },
  storageOption: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  modalButtons: { flexDirection: 'row', gap: 10, marginTop: 12 },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  saveBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
});