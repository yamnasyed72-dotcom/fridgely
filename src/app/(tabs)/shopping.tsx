import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../../context/AppContext';

type ShoppingRecord = {
  id: string;
  name: string;
  amount?: string;
  quantity?: number | string;
  unit?: string;
  recipeTag?: string;
  checked?: boolean;
};

function formatOffsetDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function ShoppingScreen() {
  const app = useApp();
  const { colors, addIngredient } = app;
  const onPrimaryColor =
    (colors as { onPrimary?: string }).onPrimary ?? '#111111';

  const rawItems = (app.shoppingItems ?? []) as ShoppingRecord[];
  const addShoppingItemFn = app.addShoppingItem as (
    name: string,
    amount?: string,
    unit?: string,
    recipeTag?: string
  ) => Promise<void> | void;
  const toggleShoppingItemFn = (app as unknown as {
    toggleShoppingItem?: (id: string) => Promise<void> | void;
  }).toggleShoppingItem;
  const deleteShoppingItemFn = (app as unknown as {
    deleteShoppingItem?: (id: string) => Promise<void> | void;
  }).deleteShoppingItem;
  const clearCompletedShoppingFn = (app as unknown as {
    clearCompletedShopping?: () => Promise<void> | void;
  }).clearCompletedShopping;

  const [localOverrides, setLocalOverrides] = useState<Record<string, boolean>>({});
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [itemName, setItemName] = useState('');
  const [qtyText, setQtyText] = useState('');

  const items = rawItems
    .filter((i) => !hiddenIds.includes(i.id))
    .map((i) => ({
      ...i,
      checked:
        localOverrides[i.id] !== undefined ? localOverrides[i.id] : Boolean(i.checked),
    }));

  async function handleAddItem() {
    const trimmedName = itemName.trim();
    if (!trimmedName) {
      Alert.alert('Missing Item', 'Please enter an item name.');
      return;
    }

    const rawQty = qtyText.trim() || '1';
    const match = rawQty.match(/^([\d.]+)\s*(.*)$/);
    const amountPart = match ? match[1] : rawQty;
    const unitPart = match && match[2] ? match[2].trim() : 'pcs';

    await addShoppingItemFn(trimmedName, amountPart, unitPart || 'pcs');
    setItemName('');
    setQtyText('');
  }

  function handleToggle(id: string, currentChecked: boolean) {
    setLocalOverrides((prev) => ({ ...prev, [id]: !currentChecked }));
    if (toggleShoppingItemFn) {
      void toggleShoppingItemFn(id);
    }
  }

  function handleDelete(id: string) {
    setHiddenIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    if (deleteShoppingItemFn) {
      void deleteShoppingItemFn(id);
    }
  }

  function handleClearCompleted() {
    const checkedIds = items.filter((i) => i.checked).map((i) => i.id);
    if (checkedIds.length === 0) {
      Alert.alert('Nothing Completed', 'Check off items first to clear them.');
      return;
    }
    setHiddenIds((prev) => Array.from(new Set([...prev, ...checkedIds])));
    if (clearCompletedShoppingFn) {
      void clearCompletedShoppingFn();
    }
  }

  async function handleMovePurchasedToInventory() {
    const purchased = items.filter((i) => i.checked);
    if (purchased.length === 0) {
      Alert.alert(
        'No Purchased Items',
        'Check the items you have bought, then tap Move purchased to Inventory.'
      );
      return;
    }

    for (const item of purchased) {
      const parsedQty = Number(item.amount ?? item.quantity ?? 1);
      await addIngredient({
        name: item.name,
        quantity: Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 1,
        unit: item.unit || 'pcs',
        category: 'Fridge',
        purchaseDate: formatOffsetDate(0),
        expiryDate: formatOffsetDate(7),
      });
    }

    const purchasedIds = purchased.map((p) => p.id);
    setHiddenIds((prev) => Array.from(new Set([...prev, ...purchasedIds])));
    if (clearCompletedShoppingFn) {
      void clearCompletedShoppingFn();
    }

    Alert.alert(
      'Moved to Inventory',
      `${purchased.length} purchased item(s) added to your Inventory.`
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: colors.text }]}>Shopping List</Text>

        <View style={styles.inputRow}>
          <TextInput
            value={itemName}
            onChangeText={setItemName}
            placeholder="Item name"
            placeholderTextColor={colors.textSecondary}
            style={[
              styles.nameInput,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />
          <TextInput
            value={qtyText}
            onChangeText={setQtyText}
            placeholder="Qty"
            placeholderTextColor={colors.textSecondary}
            style={[
              styles.qtyInput,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />
        </View>

        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: colors.primary }]}
          onPress={() => {
            void handleAddItem();
          }}
        >
          <Text style={[styles.addButtonText, { color: onPrimaryColor }]}>
            + Add Item
          </Text>
        </TouchableOpacity>

        <View style={styles.listWrap}>
          {items.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Your shopping list is empty. Add items above!
              </Text>
            </View>
          ) : (
            items.map((item) => {
              const qtyLabel = `${item.amount ?? item.quantity ?? 1} ${item.unit ?? ''}`.trim();
              const subText = item.recipeTag
                ? `${qtyLabel} · for ${item.recipeTag}`
                : qtyLabel;

              return (
                <View
                  key={item.id}
                  style={[
                    styles.itemCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <TouchableOpacity
                    style={styles.checkArea}
                    onPress={() => handleToggle(item.id, item.checked)}
                    activeOpacity={0.75}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        {
                          borderColor: item.checked ? colors.primary : colors.border,
                          backgroundColor: item.checked ? colors.primary : 'transparent',
                        },
                      ]}
                    >
                      {item.checked ? (
                        <Ionicons name="checkmark" size={14} color={onPrimaryColor} />
                      ) : null}
                    </View>

                    <View style={styles.itemTextWrap}>
                      <Text
                        style={[
                          styles.itemTitle,
                          {
                            color: item.checked ? colors.textSecondary : colors.text,
                            textDecorationLine: item.checked ? 'line-through' : 'none',
                          },
                        ]}
                      >
                        {item.name}
                      </Text>
                      <Text style={[styles.itemSub, { color: colors.textSecondary }]}>
                        {subText}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.deletePill,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                    onPress={() => handleDelete(item.id)}
                  >
                    <Text style={[styles.deleteText, { color: colors.text }]}>Delete</Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </View>

        <View style={styles.footerActions}>
          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={handleClearCompleted}
          >
            <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
              Clear completed
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={() => {
              void handleMovePurchasedToInventory();
            }}
          >
            <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
              Move purchased to Inventory
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: '800', marginBottom: 2 },
  inputRow: { flexDirection: 'row', gap: 10 },
  nameInput: {
    flex: 1,
    height: 46,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  qtyInput: {
    width: 96,
    height: 46,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  addButton: {
    height: 46,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: { fontSize: 15, fontWeight: '700' },
  listWrap: { gap: 10, marginTop: 4 },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
  },
  emptyText: { fontSize: 14 },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  checkArea: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemTextWrap: { flex: 1 },
  itemTitle: { fontSize: 15, fontWeight: '700' },
  itemSub: { fontSize: 12, marginTop: 2 },
  deletePill: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  deleteText: { fontSize: 12, fontWeight: '600' },
  footerActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  secondaryBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
});