
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { supabase } from "../lib/supabase";

type InventoryRow = {
  meal_id: number;
  stock_quantity: number;
  reorder_level: number;
  updated_at: string;
};

type MealRow = {
  id: number;
  name: string;
  category: string;
};

type TransactionRow = {
  id: number;
  meal_id: number | null;
  meal_name: string;
  transaction_type: "IN" | "OUT" | "ADJUSTMENT";
  quantity: number;
  previous_stock: number;
  new_stock: number;
  reason: string | null;
  performed_by: string | null;
  created_at: string;
};

type InventoryItem = InventoryRow & {
  meal: MealRow | null;
};

type Props = {
  mode: "admin" | "super-admin";
};

const GOLD = "#FFD700";

export default function InventoryManagementScreen({ mode }: Props) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);
  const [selectedMealId, setSelectedMealId] = useState<number | null>(null);
  const [transactionType, setTransactionType] = useState<
    "IN" | "OUT" | "ADJUSTMENT"
  >("IN");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadInventory = useCallback(async () => {
    try {
      const [inventoryResult, transactionResult] = await Promise.all([
        supabase
          .from("inventory_items")
          .select("meal_id, stock_quantity, reorder_level, updated_at")
          .order("meal_id", { ascending: true }),

        supabase
          .from("inventory_transactions")
          .select(
            "id, meal_id, meal_name, transaction_type, quantity, previous_stock, new_stock, reason, performed_by, created_at"
          )
          .order("created_at", { ascending: false })
          .limit(50),
      ]);

      if (inventoryResult.error) throw inventoryResult.error;
      if (transactionResult.error) throw transactionResult.error;

      const inventory =
        (inventoryResult.data ?? []) as InventoryRow[];

      const mealIds = inventory.map((item) => item.meal_id);

      let meals: MealRow[] = [];

      if (mealIds.length > 0) {
        const { data, error } = await supabase
          .from("meals")
          .select("id, name, category")
          .in("id", mealIds);

        if (error) throw error;
        meals = (data ?? []) as MealRow[];
      }

      const combined: InventoryItem[] = inventory.map((item) => ({
        ...item,
        meal: meals.find((meal) => meal.id === item.meal_id) ?? null,
      }));

      setItems(combined);
      setTransactions(
        (transactionResult.data ?? []) as TransactionRow[]
      );

      if (
        selectedMealId !== null &&
        !combined.some((item) => item.meal_id === selectedMealId)
      ) {
        setSelectedMealId(null);
      }
    } catch (error) {
      console.error("Inventory loading error:", error);
      Alert.alert(
        "Inventory Error",
        error instanceof Error
          ? error.message
          : "Unable to load inventory."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedMealId]);

  useFocusEffect(
    useCallback(() => {
      void loadInventory();
    }, [loadInventory])
  );

  const filteredItems = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return items;

    return items.filter((item) =>
      (item.meal?.name ?? "").toLowerCase().includes(term)
    );
  }, [items, search]);

  const selectedItem = items.find(
    (item) => item.meal_id === selectedMealId
  );

  const lowStockItems = items.filter(
    (item) => item.stock_quantity <= item.reorder_level
  );

  const totalStock = items.reduce(
    (total, item) => total + item.stock_quantity,
    0
  );

  const handleStockUpdate = async () => {
    if (selectedMealId === null) {
      Alert.alert("Select Meal", "Please select a meal first.");
      return;
    }

    const parsedQuantity = Number(quantity);

    if (!Number.isInteger(parsedQuantity) || !Number.isFinite(parsedQuantity)) {
      Alert.alert("Invalid Quantity", "Enter a valid whole number.");
      return;
    }

    if (transactionType === "ADJUSTMENT") {
      if (parsedQuantity < 0) {
        Alert.alert(
          "Invalid Adjustment",
          "Target stock cannot be negative."
        );
        return;
      }
    } else if (parsedQuantity <= 0) {
      Alert.alert(
        "Invalid Quantity",
        "Stock IN and OUT must be greater than zero."
      );
      return;
    }

    if (
      transactionType === "OUT" &&
      selectedItem &&
      parsedQuantity > selectedItem.stock_quantity
    ) {
      Alert.alert(
        "Insufficient Stock",
        `Available stock: ${selectedItem.stock_quantity}`
      );
      return;
    }

    setSaving(true);

    try {
      const { data, error } = await supabase.rpc(
        "manage_inventory_stock",
        {
          p_meal_id: selectedMealId,
          p_transaction_type: transactionType,
          p_quantity: parsedQuantity,
          p_reason: reason.trim() || null,
        }
      );

      if (error) throw error;

      const result = data as {
        success?: boolean;
        message?: string;
        new_stock?: number;
        meal_name?: string;
      } | null;

      setQuantity("");
      setReason("");

      await loadInventory();

      Alert.alert(
        "Inventory Updated",
        `${result?.meal_name ?? "Meal"}\nNew stock: ${
          result?.new_stock ?? "Updated"
        }\n${result?.message ?? "Transaction successful."}`
      );
    } catch (error) {
      console.error("Stock update error:", error);
      Alert.alert(
        "Transaction Failed",
        error instanceof Error
          ? error.message
          : "Unable to update stock."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    void loadInventory();
  };

  const formatDate = (value: string) =>
    new Date(value).toLocaleString("en-PH", {
      dateStyle: "medium",
      timeStyle: "short",
    });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={GOLD}
          colors={[GOLD]}
        />
      }
    >
      <View style={styles.header}>
        <Text style={styles.brand}>GERALDZONE</Text>
        <Text style={styles.title}>Inventory Management</Text>
        <Text style={styles.subtitle}>
          {mode === "admin"
            ? "Manage meal stock and record stock movements."
            : "System-wide inventory monitoring and stock movements."}
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color={GOLD}
          style={{ marginTop: 40 }}
        />
      ) : (
        <>
          <View style={styles.statsGrid}>
            <StatCard label="INVENTORY ITEMS" value={items.length} />
            <StatCard label="TOTAL STOCK" value={totalStock} />
            <StatCard
              label="LOW STOCK"
              value={lowStockItems.length}
              warning
            />
          </View>

          <Text style={styles.sectionTitle}>Stock Transaction</Text>

          <View style={styles.panel}>
            <Text style={styles.fieldLabel}>SELECT MEAL</Text>

            <View style={styles.mealPicker}>
              {items.map((item) => (
                <TouchableOpacity
                  key={item.meal_id}
                  style={[
                    styles.mealOption,
                    selectedMealId === item.meal_id &&
                      styles.mealOptionActive,
                  ]}
                  onPress={() => setSelectedMealId(item.meal_id)}
                >
                  <Text
                    style={[
                      styles.mealOptionText,
                      selectedMealId === item.meal_id &&
                        styles.mealOptionTextActive,
                    ]}
                  >
                    {item.meal?.name ?? `Meal #${item.meal_id}`}
                  </Text>
                  <Text style={styles.mealOptionStock}>
                    Stock: {item.stock_quantity}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {selectedItem && (
              <View style={styles.selectedInfo}>
                <Text style={styles.selectedName}>
                  {selectedItem.meal?.name ?? "Selected Meal"}
                </Text>
                <Text style={styles.selectedStock}>
                  Current Stock: {selectedItem.stock_quantity}
                </Text>
                <Text style={styles.selectedStock}>
                  Reorder Level: {selectedItem.reorder_level}
                </Text>
              </View>
            )}

            <Text style={styles.fieldLabel}>TRANSACTION TYPE</Text>

            <View style={styles.typeRow}>
              {(["IN", "OUT", "ADJUSTMENT"] as const).map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.typeButton,
                    transactionType === type && styles.typeButtonActive,
                  ]}
                  onPress={() => setTransactionType(type)}
                >
                  <Text
                    style={[
                      styles.typeText,
                      transactionType === type && styles.typeTextActive,
                    ]}
                  >
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.fieldLabel}>
              {transactionType === "ADJUSTMENT"
                ? "TARGET STOCK QUANTITY"
                : "QUANTITY"}
            </Text>

            <TextInput
              value={quantity}
              onChangeText={setQuantity}
              placeholder={
                transactionType === "ADJUSTMENT"
                  ? "Enter new total stock"
                  : "Enter quantity"
              }
              placeholderTextColor="#777777"
              keyboardType="number-pad"
              style={styles.input}
            />

            <Text style={styles.fieldLabel}>REASON (OPTIONAL)</Text>

            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="e.g. New delivery, damaged items..."
              placeholderTextColor="#777777"
              style={styles.input}
              maxLength={200}
            />

            <TouchableOpacity
              style={styles.submitButton}
              onPress={handleStockUpdate}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color={GOLD} />
              ) : (
                <Text style={styles.submitText}>
                  SAVE STOCK TRANSACTION
                </Text>
              )}
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionTitle}>Meal Inventory</Text>

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search meal..."
            placeholderTextColor="#777777"
            style={styles.input}
          />

          {filteredItems.map((item) => {
            const isLow =
              item.stock_quantity <= item.reorder_level;

            return (
              <TouchableOpacity
                key={item.meal_id}
                style={styles.inventoryCard}
                onPress={() => setSelectedMealId(item.meal_id)}
              >
                <View style={styles.inventoryInfo}>
                  <Text style={styles.inventoryName}>
                    {item.meal?.name ?? `Meal #${item.meal_id}`}
                  </Text>
                  <Text style={styles.inventoryCategory}>
                    {item.meal?.category ?? "Uncategorized"}
                  </Text>
                  <Text
                    style={[
                      styles.stockStatus,
                      isLow ? styles.lowText : styles.goodText,
                    ]}
                  >
                    {isLow ? "LOW STOCK" : "STOCK AVAILABLE"}
                  </Text>
                </View>

                <View style={styles.stockNumberBox}>
                  <Text
                    style={[
                      styles.stockNumber,
                      isLow && styles.lowText,
                    ]}
                  >
                    {item.stock_quantity}
                  </Text>
                  <Text style={styles.reorderText}>
                    Reorder: {item.reorder_level}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}

          {filteredItems.length === 0 && (
            <Text style={styles.emptyText}>
              No inventory items found.
            </Text>
          )}

          <Text style={styles.sectionTitle}>
            Recent Stock Transactions
          </Text>

          {transactions.length === 0 ? (
            <View style={styles.emptyPanel}>
              <Ionicons
                name="file-tray-outline"
                size={30}
                color="#888888"
              />
              <Text style={styles.emptyText}>
                No stock transactions recorded yet.
              </Text>
            </View>
          ) : (
            transactions.map((transaction) => (
              <View
                key={transaction.id}
                style={styles.transactionCard}
              >
                <View style={styles.transactionTop}>
                  <Text style={styles.transactionMeal}>
                    {transaction.meal_name}
                  </Text>
                  <Text
                    style={[
                      styles.transactionType,
                      transaction.transaction_type === "IN"
                        ? styles.goodText
                        : transaction.transaction_type === "OUT"
                          ? styles.lowText
                          : styles.adjustText,
                    ]}
                  >
                    {transaction.transaction_type}
                  </Text>
                </View>

                <Text style={styles.transactionDetail}>
                  Quantity changed: {transaction.quantity}
                </Text>
                <Text style={styles.transactionDetail}>
                  {transaction.previous_stock} → {transaction.new_stock}
                </Text>
                {!!transaction.reason && (
                  <Text style={styles.transactionReason}>
                    {transaction.reason}
                  </Text>
                )}
                <Text style={styles.transactionDate}>
                  {formatDate(transaction.created_at)}
                </Text>
              </View>
            ))
          )}
        </>
      )}
    </ScrollView>
  );
}

function StatCard({
  label,
  value,
  warning = false,
}: {
  label: string;
  value: number;
  warning?: boolean;
}) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text
        style={[
          styles.statValue,
          warning && { color: "#FF7777" },
        ]}
      >
        {value.toLocaleString()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#080D0B",
  },
  content: {
    padding: 18,
    paddingBottom: 45,
  },
  header: {
    marginTop: 15,
    marginBottom: 22,
  },
  brand: {
    color: GOLD,
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 3,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "bold",
    marginTop: 10,
  },
  subtitle: {
    color: "#999999",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 6,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  statCard: {
    flex: 1,
    minWidth: "29%",
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 13,
    padding: 13,
  },
  statLabel: {
    color: "#999999",
    fontSize: 9,
    fontWeight: "bold",
  },
  statValue: {
    color: GOLD,
    fontSize: 25,
    fontWeight: "bold",
    marginTop: 12,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
    marginTop: 26,
    marginBottom: 13,
  },
  panel: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 15,
    padding: 15,
  },
  fieldLabel: {
    color: "#AAAAAA",
    fontSize: 10,
    fontWeight: "bold",
    marginTop: 14,
    marginBottom: 8,
  },
  mealPicker: {
    gap: 8,
  },
  mealOption: {
    backgroundColor: "#080D0B",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 10,
    padding: 11,
  },
  mealOptionActive: {
    borderColor: GOLD,
    backgroundColor: "#1A1912",
  },
  mealOptionText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
  },
  mealOptionTextActive: {
    color: GOLD,
  },
  mealOptionStock: {
    color: "#999999",
    fontSize: 10,
    marginTop: 4,
  },
  selectedInfo: {
    backgroundColor: "#080D0B",
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
  },
  selectedName: {
    color: GOLD,
    fontSize: 13,
    fontWeight: "bold",
    marginBottom: 5,
  },
  selectedStock: {
    color: "#AAAAAA",
    fontSize: 11,
    marginTop: 3,
  },
  typeRow: {
    flexDirection: "row",
    gap: 7,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 9,
    alignItems: "center",
    backgroundColor: "#080D0B",
    borderWidth: 1,
    borderColor: "#263329",
  },
  typeButtonActive: {
    borderColor: GOLD,
    backgroundColor: "#1A1912",
  },
  typeText: {
    color: "#AAAAAA",
    fontSize: 10,
    fontWeight: "bold",
  },
  typeTextActive: {
    color: GOLD,
  },
  input: {
    backgroundColor: "#080D0B",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 12,
    color: "#FFFFFF",
    fontSize: 12,
    marginBottom: 5,
  },
  submitButton: {
    backgroundColor: "#1A1912",
    minHeight: 44,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: GOLD,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 18,
  },
  submitText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: "bold",
  },
  inventoryCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 13,
    padding: 14,
    marginBottom: 9,
  },
  inventoryInfo: {
    flex: 1,
  },
  inventoryName: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
  },
  inventoryCategory: {
    color: "#888888",
    fontSize: 10,
    marginTop: 4,
  },
  stockStatus: {
    fontSize: 9,
    fontWeight: "bold",
    marginTop: 7,
  },
  stockNumberBox: {
    alignItems: "flex-end",
    marginLeft: 10,
  },
  stockNumber: {
    color: GOLD,
    fontSize: 24,
    fontWeight: "bold",
  },
  reorderText: {
    color: "#888888",
    fontSize: 9,
    marginTop: 3,
  },
  goodText: {
    color: "#9CFFB5",
  },
  lowText: {
    color: "#FF7777",
  },
  adjustText: {
    color: "#64B5F6",
  },
  transactionCard: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 12,
    padding: 13,
    marginBottom: 9,
  },
  transactionTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  transactionMeal: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
    flex: 1,
  },
  transactionType: {
    fontSize: 10,
    fontWeight: "bold",
  },
  transactionDetail: {
    color: "#AAAAAA",
    fontSize: 10,
    marginTop: 6,
  },
  transactionReason: {
    color: GOLD,
    fontSize: 10,
    marginTop: 7,
  },
  transactionDate: {
    color: "#777777",
    fontSize: 9,
    marginTop: 8,
  },
  emptyPanel: {
    alignItems: "center",
    backgroundColor: "#101914",
    borderRadius: 12,
    padding: 22,
  },
  emptyText: {
    color: "#999999",
    fontSize: 11,
    textAlign: "center",
    marginTop: 10,
  },
});
