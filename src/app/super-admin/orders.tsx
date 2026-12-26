
import { useCallback, useEffect, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import Ionicons from "@expo/vector-icons/Ionicons";
import { supabase } from "../../lib/supabase";

type OrderStatus =
  | "pending"
  | "paid"
  | "processing"
  | "completed"
  | "cancelled";

type Order = {
  id: string;
  user_id: string;
  customer_name: string | null;
  phone: string | null;
  address: string | null;
  payment_method: string | null;
  subtotal: number | string | null;
  delivery_fee: number | string | null;
  total: number | string | null;
  status: string | null;
  created_at: string;
};

type OrderItem = {
  id: number;
  order_id: string;
  meal_name: string;
  unit_price: number | string;
  quantity: number;
  line_total: number | string;
};

const STATUSES = [
  "all",
  "pending",
  "paid",
  "processing",
  "completed",
  "cancelled",
] as const;

const VALID_STATUSES: OrderStatus[] = [
  "pending",
  "paid",
  "processing",
  "completed",
  "cancelled",
];

const formatCurrency = (amount: number | string | null) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatDate = (date: string) => {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Unknown date";
  }

  return parsed.toLocaleString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const statusColor = (status: string | null) => {
  switch ((status ?? "").toLowerCase()) {
    case "pending":
      return "#E6B84A";
    case "paid":
      return "#4DD0E1";
    case "processing":
      return "#64B5F6";
    case "completed":
      return "#66BB6A";
    case "cancelled":
      return "#EF5350";
    default:
      return "#AAAAAA";
  }
};

export default function OrderManagement() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updating, setUpdating] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");

  const [selectedOrder, setSelectedOrder] =
    useState<Order | null>(null);

  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);

  const loadOrders = useCallback(async () => {
    try {
      setErrorMessage("");

      const { data, error } = await supabase
        .from("orders")
        .select(
          "id, user_id, customer_name, phone, address, payment_method, subtotal, delivery_fee, total, status, created_at"
        )
        .order("created_at", { ascending: false });

      if (error) throw error;

      setOrders((data ?? []) as Order[]);
    } catch (error) {
      console.error("Order Management Error:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load orders."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadOrders());

    const channel = supabase
      .channel("super-admin-orders")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
        },
        () => {
          void loadOrders();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadOrders]);

  const openOrderDetails = async (order: Order) => {
    setSelectedOrder(order);
    setOrderItems([]);
    setItemsLoading(true);

    try {
      const { data, error } = await supabase
        .from("order_items")
        .select(
          "id, order_id, meal_name, unit_price, quantity, line_total"
        )
        .eq("order_id", order.id);

      if (error) throw error;

      setOrderItems((data ?? []) as OrderItem[]);
    } catch (error) {
      console.error("Order Items Error:", error);

      Alert.alert(
        "Unable to Load Items",
        error instanceof Error
          ? error.message
          : "Could not retrieve order items."
      );
    } finally {
      setItemsLoading(false);
    }
  };

  const updateOrderStatus = (nextStatus: OrderStatus) => {
    if (!selectedOrder) return;

    const currentStatus = (
      selectedOrder.status ?? ""
    ).toLowerCase();

    if (currentStatus === nextStatus) {
      return;
    }

    Alert.alert(
      "Confirm Status Update",
      `Change this order from "${currentStatus}" to "${nextStatus}"?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Update",
          onPress: () => {
            void saveOrderStatus(nextStatus);
          },
        },
      ]
    );
  };

  
    
    const saveOrderStatus = async (nextStatus: OrderStatus) => {
        if (!selectedOrder || updating) return;

        try {
            setUpdating(true);

            const { data, error } = await supabase.rpc(
            "admin_update_order_status",
            {
                p_order_id: selectedOrder.id,
                p_next_status: nextStatus,
            }
            );

            if (error) throw error;
            if (!data) throw new Error("No updated order returned.");

            const updatedOrder = data as Order;

            setSelectedOrder(updatedOrder);

            setOrders((previous) =>
            previous.map((order) =>
                order.id === updatedOrder.id
                ? updatedOrder
                : order
            )
            );

            Alert.alert(
            "Success",
            nextStatus === "cancelled"
                ? "Order cancelled. Inventory has been restored."
                : `Order status updated to ${nextStatus}.`
            );
        } catch (error) {
            console.error("Order Status Update Error:", error);

            Alert.alert(
            "Update Failed",
            error instanceof Error
                ? error.message
                : "Unable to update order status."
            );
        } finally {
            setUpdating(false);
        }
    };



  const filteredOrders = orders.filter((order) => {
    const matchesStatus =
      filter === "all" ||
      (order.status ?? "").toLowerCase() === filter;

    const searchText = search.trim().toLowerCase();

    const matchesSearch =
      !searchText ||
      order.customer_name?.toLowerCase().includes(searchText) ||
      order.id.toLowerCase().includes(searchText) ||
      order.phone?.toLowerCase().includes(searchText);

    return matchesStatus && matchesSearch;
  });

  const countStatus = (status: string) =>
    orders.filter(
      (order) =>
        (order.status ?? "").toLowerCase() === status
    ).length;

  const renderOrder = ({ item }: { item: Order }) => {
    const color = statusColor(item.status);

    return (
      <Pressable
        style={styles.orderCard}
        onPress={() => void openOrderDetails(item)}
      >
        <View style={styles.orderTop}>
          <View style={styles.orderIcon}>
            <Ionicons
              name="receipt-outline"
              size={22}
              color="#FFD700"
            />
          </View>

          <View style={styles.orderInfo}>
            <Text style={styles.orderCustomer}>
              {item.customer_name || "Unknown Customer"}
            </Text>

            <Text style={styles.orderId} numberOfLines={1}>
              #{item.id}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              { borderColor: color },
            ]}
          >
            <Text style={[styles.statusText, { color }]}>
              {(item.status ?? "unknown").toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.orderDivider} />

        <View style={styles.orderBottom}>
          <View>
            <Text style={styles.orderDate}>
              {formatDate(item.created_at)}
            </Text>

            <Text style={styles.paymentText}>
              {(item.payment_method ?? "N/A").toUpperCase()}
            </Text>
          </View>

          <View style={styles.orderAmount}>
            <Text style={styles.amountLabel}>TOTAL</Text>

            <Text style={styles.amountValue}>
              {formatCurrency(item.total)}
            </Text>
          </View>
        </View>

        <View style={styles.viewDetails}>
          <Text style={styles.viewDetailsText}>
            View Order Details
          </Text>

          <Ionicons
            name="chevron-forward"
            size={15}
            color="#FFD700"
          />
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.brand}>ZONE</Text>

        <Text style={styles.title}>Order Management</Text>

        <Text style={styles.subtitle}>
          Monitor and manage all customer orders
        </Text>
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryIcon}>
          <Ionicons
            name="receipt-outline"
            size={25}
            color="#FFD700"
          />
        </View>

        <View>
          <Text style={styles.summaryLabel}>
            TOTAL ORDERS
          </Text>

          <Text style={styles.summaryValue}>
            {orders.length.toLocaleString()}
          </Text>
        </View>
      </View>

      <View style={styles.searchBox}>
        <Ionicons
          name="search-outline"
          size={19}
          color="#888888"
        />

        <TextInput
          style={styles.searchInput}
          placeholder="Search customer, phone or order ID..."
          placeholderTextColor="#777777"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContent}
      >
        {STATUSES.map((status) => {
          const active = filter === status;

          const count =
            status === "all"
              ? orders.length
              : countStatus(status);

          return (
            <Pressable
              key={status}
              onPress={() => setFilter(status)}
              style={[
                styles.filterButton,
                active && styles.activeFilter,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  active && styles.activeFilterText,
                ]}
              >
                {status.charAt(0).toUpperCase() +
                  status.slice(1)} ({count})
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {!!errorMessage && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>
            {errorMessage}
          </Text>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#FFD700" />

          <Text style={styles.loadingText}>
            Loading orders...
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={(item) => item.id}
          renderItem={renderOrder}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadOrders();
              }}
              tintColor="#FFD700"
              colors={["#FFD700"]}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons
                name="receipt-outline"
                size={42}
                color="#555555"
              />

              <Text style={styles.emptyTitle}>
                No Orders Found
              </Text>

              <Text style={styles.emptyText}>
                No orders match your current search or filter.
              </Text>
            </View>
          }
        />
      )}

      <Modal
        visible={selectedOrder !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedOrder(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  Order Details
                </Text>

                <Text style={styles.modalSubtitle}>
                  Review and update order information
                </Text>
              </View>

              <Pressable
                onPress={() => setSelectedOrder(null)}
                style={styles.closeButton}
              >
                <Ionicons
                  name="close"
                  size={23}
                  color="#FFD700"
                />
              </Pressable>
            </View>

            {selectedOrder && (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.modalScroll}
              >
                <Text style={styles.detailLabel}>
                  ORDER ID
                </Text>

                <Text style={styles.detailValue}>
                  {selectedOrder.id}
                </Text>

                <Text style={styles.detailLabel}>
                  CUSTOMER
                </Text>

                <Text style={styles.detailValue}>
                  {selectedOrder.customer_name || "Unknown"}
                </Text>

                <Text style={styles.detailLabel}>
                  PHONE
                </Text>

                <Text style={styles.detailValue}>
                  {selectedOrder.phone || "Not provided"}
                </Text>

                <Text style={styles.detailLabel}>
                  DELIVERY ADDRESS
                </Text>

                <Text style={styles.detailValue}>
                  {selectedOrder.address || "Not provided"}
                </Text>

                <Text style={styles.detailLabel}>
                  PAYMENT METHOD
                </Text>

                <Text style={styles.detailValue}>
                  {(selectedOrder.payment_method || "N/A").toUpperCase()}
                </Text>

                <Text style={styles.detailLabel}>
                  ORDER DATE
                </Text>

                <Text style={styles.detailValue}>
                  {formatDate(selectedOrder.created_at)}
                </Text>

                <View style={styles.modalDivider} />

                <Text style={styles.sectionTitle}>
                  ORDER ITEMS
                </Text>

                {itemsLoading ? (
                  <ActivityIndicator
                    color="#FFD700"
                    style={{ marginVertical: 20 }}
                  />
                ) : orderItems.length === 0 ? (
                  <Text style={styles.noItems}>
                    No order items found.
                  </Text>
                ) : (
                  orderItems.map((item) => (
                    <View
                      key={item.id}
                      style={styles.itemRow}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemName}>
                          {item.meal_name}
                        </Text>

                        <Text style={styles.itemQuantity}>
                          {item.quantity} × {formatCurrency(item.unit_price)}
                        </Text>
                      </View>

                      <Text style={styles.itemTotal}>
                        {formatCurrency(item.line_total)}
                      </Text>
                    </View>
                  ))
                )}

                <View style={styles.modalDivider} />

                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Subtotal</Text>
                  <Text style={styles.totalText}>
                    {formatCurrency(selectedOrder.subtotal)}
                  </Text>
                </View>

                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>
                    Delivery Fee
                  </Text>

                  <Text style={styles.totalText}>
                    {formatCurrency(selectedOrder.delivery_fee)}
                  </Text>
                </View>

                <View style={styles.grandTotalRow}>
                  <Text style={styles.grandTotalLabel}>
                    TOTAL
                  </Text>

                  <Text style={styles.grandTotalValue}>
                    {formatCurrency(selectedOrder.total)}
                  </Text>
                </View>

                <View style={styles.modalDivider} />

                <Text style={styles.sectionTitle}>
                  UPDATE ORDER STATUS
                </Text>

                <Text style={styles.currentStatus}>
                  Current: {(selectedOrder.status ?? "unknown").toUpperCase()}
                </Text>

                {VALID_STATUSES.map((status) => {
                  const active =
                    (selectedOrder.status ?? "").toLowerCase() === status;

                  const color = statusColor(status);

                  return (
                    <Pressable
                      key={status}
                      disabled={active || updating}
                      onPress={() => updateOrderStatus(status)}
                      style={[
                        styles.statusOption,
                        {
                          borderColor: color,
                          opacity: active ? 0.55 : 1,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.statusDot,
                          { backgroundColor: color },
                        ]}
                      />

                      <Text
                        style={[
                          styles.statusOptionText,
                          { color },
                        ]}
                      >
                        {status.toUpperCase()}
                      </Text>

                      {active && (
                        <Ionicons
                          name="checkmark-circle"
                          size={19}
                          color={color}
                        />
                      )}
                    </Pressable>
                  );
                })}

                {updating && (
                  <View style={styles.updating}>
                    <ActivityIndicator color="#FFD700" />

                    <Text style={styles.loadingText}>
                      Updating order...
                    </Text>
                  </View>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#080D0B",
    paddingHorizontal: 18,
  },

  header: {
    paddingTop: 20,
    paddingBottom: 18,
  },

  brand: {
    color: "#FFD700",
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 3,
  },

  title: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "bold",
    marginTop: 10,
  },

  subtitle: {
    color: "#888888",
    fontSize: 11,
    marginTop: 6,
  },

  summaryCard: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#554A18",
    borderRadius: 15,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 15,
  },

  summaryIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: "#1A1912",
    alignItems: "center",
    justifyContent: "center",
  },

  summaryLabel: {
    color: "#AAAAAA",
    fontSize: 9,
    fontWeight: "bold",
  },

  summaryValue: {
    color: "#FFD700",
    fontSize: 25,
    fontWeight: "bold",
    marginTop: 4,
  },

  searchBox: {
    height: 46,
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 12,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },

  searchInput: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 11,
  },

  filterScroll: {
    maxHeight: 47,
    marginTop: 12,
    marginBottom: 10,
  },

  filterContent: {
    gap: 8,
    alignItems: "center",
    paddingRight: 10,
  },

  filterButton: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 20,
  },

  activeFilter: {
    backgroundColor: "#1A1912",
    borderColor: "#FFD700",
  },

  filterText: {
    color: "#AAAAAA",
    fontSize: 10,
  },

  activeFilterText: {
    color: "#FFD700",
    fontWeight: "bold",
  },

  listContent: {
    paddingBottom: 35,
    flexGrow: 1,
  },

  orderCard: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },

  orderTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  orderIcon: {
    width: 42,
    height: 42,
    backgroundColor: "#1A1912",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  orderInfo: {
    flex: 1,
  },

  orderCustomer: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
  },

  orderId: {
    color: "#777777",
    fontSize: 9,
    marginTop: 5,
  },

  statusBadge: {
    borderWidth: 1,
    borderRadius: 7,
    paddingHorizontal: 7,
    paddingVertical: 5,
  },

  statusText: {
    fontSize: 8,
    fontWeight: "bold",
  },

  orderDivider: {
    height: 1,
    backgroundColor: "#263329",
    marginVertical: 12,
  },

  orderBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  orderDate: {
    color: "#AAAAAA",
    fontSize: 9,
  },

  paymentText: {
    color: "#888888",
    fontSize: 9,
    marginTop: 6,
  },

  orderAmount: {
    alignItems: "flex-end",
  },

  amountLabel: {
    color: "#888888",
    fontSize: 8,
  },

  amountValue: {
    color: "#FFD700",
    fontSize: 14,
    fontWeight: "bold",
    marginTop: 4,
  },

  viewDetails: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 5,
    marginTop: 12,
  },

  viewDetailsText: {
    color: "#FFD700",
    fontSize: 10,
    fontWeight: "bold",
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  loadingText: {
    color: "#AAAAAA",
    fontSize: 11,
    marginTop: 9,
  },

  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 55,
  },

  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
    marginTop: 14,
  },

  emptyText: {
    color: "#888888",
    fontSize: 10,
    marginTop: 7,
    textAlign: "center",
  },

  errorBox: {
    backgroundColor: "#241313",
    borderWidth: 1,
    borderColor: "#743333",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },

  errorText: {
    color: "#FF9999",
    fontSize: 11,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.82)",
    justifyContent: "flex-end",
  },

  modalContent: {
    backgroundColor: "#080D0B",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    borderColor: "#554A18",
    padding: 19,
    maxHeight: "90%",
  },

  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#263329",
  },

  modalTitle: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "bold",
  },

  modalSubtitle: {
    color: "#888888",
    fontSize: 10,
    marginTop: 5,
  },

  closeButton: {
    width: 37,
    height: 37,
    borderRadius: 20,
    backgroundColor: "#1A1912",
    borderWidth: 1,
    borderColor: "#554A18",
    alignItems: "center",
    justifyContent: "center",
  },

  modalScroll: {
    paddingBottom: 30,
  },

  detailLabel: {
    color: "#888888",
    fontSize: 9,
    fontWeight: "bold",
    marginTop: 17,
  },

  detailValue: {
    color: "#FFFFFF",
    fontSize: 12,
    marginTop: 6,
    lineHeight: 18,
  },

  modalDivider: {
    height: 1,
    backgroundColor: "#263329",
    marginVertical: 18,
  },

  sectionTitle: {
    color: "#FFD700",
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 12,
  },

  noItems: {
    color: "#888888",
    fontSize: 11,
    paddingVertical: 15,
  },

  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: "#202B23",
  },

  itemName: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "bold",
  },

  itemQuantity: {
    color: "#888888",
    fontSize: 10,
    marginTop: 5,
  },

  itemTotal: {
    color: "#FFD700",
    fontSize: 11,
    fontWeight: "bold",
  },

  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  totalLabel: {
    color: "#AAAAAA",
    fontSize: 11,
  },

  totalText: {
    color: "#FFFFFF",
    fontSize: 11,
  },

  grandTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },

  grandTotalLabel: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
  },

  grandTotalValue: {
    color: "#FFD700",
    fontSize: 17,
    fontWeight: "bold",
  },

  currentStatus: {
    color: "#AAAAAA",
    fontSize: 10,
    marginBottom: 12,
  },

  statusOption: {
    minHeight: 43,
    backgroundColor: "#101914",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 13,
    marginBottom: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 10,
  },

  statusOptionText: {
    flex: 1,
    fontSize: 10,
    fontWeight: "bold",
  },

  updating: {
    alignItems: "center",
    padding: 15,
  },
});
