
import { useCallback, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  useFocusEffect,
  useRouter,
} from "expo-router";

import { supabase } from "../lib/supabase";

interface OrderItem {
  id: number;
  meal_name: string;
  quantity: number;
}

interface SupabaseOrder {
  id: string;
  customer_name: string;
  payment_method: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  status: string;
  created_at: string;
  order_items: OrderItem[];
}

export default function OrderHistoryScreen() {
  const router = useRouter();

  const [orders, setOrders] = useState<SupabaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [cancellingOrderId, setCancellingOrderId] =
    useState<string | null>(null);

  // LOAD CUSTOMER ORDERS
  const loadOrders = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const { data, error } = await supabase
        .from("orders")
        .select(`
          id,
          customer_name,
          payment_method,
          subtotal,
          delivery_fee,
          total,
          status,
          created_at,
          order_items (
            id,
            meal_name,
            quantity
          )
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setOrders((data ?? []) as SupabaseOrder[]);
    } catch (error: any) {
      console.error("Order history error:", error);

      setErrorMessage(
        error?.message || "Unable to load order history."
      );
    } finally {
      setLoading(false);
    }
  };

  // LOAD WHEN SCREEN IS FOCUSED
  useFocusEffect(
    useCallback(() => {
      loadOrders();
    }, [])
  );

  // CUSTOMER ORDER CANCELLATION
  
const cancelOrder = (order: SupabaseOrder) => {
  if (order.status.toLowerCase() !== "pending") {
    return;
  }

  if (cancellingOrderId !== null) {
    return;
  }

  const performCancellation = async () => {
    try {
      setCancellingOrderId(order.id);

      const { data, error } = await supabase.rpc(
        "cancel_my_order",
        {
          p_order_id: order.id,
        }
      );

      if (error) throw error;

      if (!data) {
        throw new Error("No updated order was returned.");
      }

      await loadOrders();

      if (Platform.OS === "web") {
        window.alert(
          "Your order has been cancelled successfully. Inventory has been restored."
        );
      } else {
        Alert.alert(
          "Order Cancelled",
          "Your order has been cancelled successfully. Inventory has been restored."
        );
      }
    } catch (error: any) {
      console.error(
        "Customer Order Cancellation Error:",
        error
      );

      const message =
        error?.message ||
        "Unable to cancel your order. Please try again.";

      if (Platform.OS === "web") {
        window.alert("Cancellation Failed\n\n" + message);
      } else {
        Alert.alert("Cancellation Failed", message);
      }
    } finally {
      setCancellingOrderId(null);
    }
  };

  // WEB CONFIRMATION
  if (Platform.OS === "web") {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this order? The inventory will be restored automatically."
    );

    if (confirmed) {
      void performCancellation();
    }

    return;
  }

  // ANDROID / IOS CONFIRMATION
  Alert.alert(
    "Cancel Order",
    "Are you sure you want to cancel this order? The inventory will be restored automatically.",
    [
      {
        text: "Keep Order",
        style: "cancel",
      },
      {
        text: "Yes, Cancel",
        style: "destructive",
        onPress: () => {
          void performCancellation();
        },
      },
    ]
  );
};


  // ORDER CARD
  const renderOrder = ({
    item,
  }: {
    item: SupabaseOrder;
  }) => {
    const date = new Date(
      item.created_at
    ).toLocaleString();

    const itemCount = (item.order_items ?? []).reduce(
      (sum, orderItem) =>
        sum + Number(orderItem.quantity),
      0
    );

    const isPending =
      item.status.toLowerCase() === "pending";

    const isCancelling =
      cancellingOrderId === item.id;

    return (
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.orderNumber}>
            {item.id}
          </Text>

          <Text style={styles.status}>
            {item.status.toUpperCase()}
          </Text>
        </View>

        <Text style={styles.customer}>
          {item.customer_name}
        </Text>

        <Text style={styles.details}>
          {itemCount} item(s)
        </Text>

        <Text style={styles.details}>
          Payment:{" "}
          {item.payment_method === "gcash"
            ? "GCash"
            : "ATM / Debit Card"}
        </Text>

        <Text style={styles.details}>
          Date: {date}
        </Text>

        <View style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.totalLabel}>
            Total
          </Text>

          <Text style={styles.total}>
            ₱{Number(item.total).toFixed(2)}
          </Text>
        </View>

        {/* CANCEL ORDER BUTTON */}
        {isPending && (
          <TouchableOpacity
            style={[
              styles.cancelButton,
              cancellingOrderId !== null &&
                styles.disabledButton,
            ]}
            disabled={cancellingOrderId !== null}
            onPress={() => cancelOrder(item)}
          >
            {isCancelling ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.cancelButtonText}>
                Cancel Order
              </Text>
            )}
          </TouchableOpacity>
        )}

        {item.status.toLowerCase() === "cancelled" && (
          <Text style={styles.cancelledText}>
            This order has been cancelled.
          </Text>
        )}
      </View>
    );
  };

  // LOADING SCREEN
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          color="#FFD700"
          size="large"
        />

        <Text style={styles.loadingText}>
          Loading order history...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Order History
      </Text>

      <Text style={styles.subtitle}>
        Your previous orders
      </Text>

      {errorMessage ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>
            Unable to Load Orders
          </Text>

          <Text style={styles.emptyText}>
            {errorMessage}
          </Text>

          <TouchableOpacity
            style={styles.button}
            onPress={loadOrders}
          >
            <Text style={styles.buttonText}>
              Try Again
            </Text>
          </TouchableOpacity>
        </View>
      ) : orders.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>
            📦
          </Text>

          <Text style={styles.emptyTitle}>
            No Orders Yet
          </Text>

          <Text style={styles.emptyText}>
            Your previous orders will appear here.
          </Text>

          <TouchableOpacity
            style={styles.button}
            onPress={() => router.replace("/")}
          >
            <Text style={styles.buttonText}>
              Explore Meals
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          renderItem={renderOrder}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshing={loading}
          onRefresh={loadOrders}
        />
      )}

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.back()}
      >
        <Text style={styles.backText}>
          Back
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#080D0B",
    padding: 20,
  },

  center: {
    flex: 1,
    backgroundColor: "#080D0B",
    justifyContent: "center",
    alignItems: "center",
  },

  loadingText: {
    color: "#AAAAAA",
    marginTop: 12,
    fontSize: 12,
  },

  title: {
    color: "#FFD700",
    fontSize: 27,
    fontWeight: "bold",
  },

  subtitle: {
    color: "#AAAAAA",
    marginTop: 5,
    marginBottom: 20,
  },

  list: {
    paddingBottom: 20,
  },

  card: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#34483A",
    borderRadius: 13,
    padding: 16,
    marginBottom: 14,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },

  orderNumber: {
    color: "#FFD700",
    fontSize: 13,
    fontWeight: "bold",
    flexShrink: 1,
  },

  status: {
    color: "#E5B84B",
    fontSize: 12,
    fontWeight: "bold",
  },

  customer: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 13,
  },

  details: {
    color: "#AAAAAA",
    fontSize: 12,
    marginTop: 7,
  },

  divider: {
    height: 1,
    backgroundColor: "#34483A",
    marginVertical: 13,
  },

  totalLabel: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },

  total: {
    color: "#FFD700",
    fontWeight: "bold",
    fontSize: 18,
  },

  cancelButton: {
    backgroundColor: "#1A1912",
    borderWidth: 1,
    borderColor: "#E05252",
    borderRadius: 30,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
  },

  cancelButtonText: {
    color: "#FF7070",
    fontSize: 12,
    fontWeight: "bold",
  },

  disabledButton: {
    opacity: 0.5,
  },

  cancelledText: {
    color: "#FF7070",
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 15,
    textAlign: "center",
  },

  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  emptyIcon: {
    fontSize: 55,
    marginBottom: 12,
  },

  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
  },

  emptyText: {
    color: "#AAAAAA",
    marginTop: 8,
    marginBottom: 20,
    textAlign: "center",
  },

  button: {
    backgroundColor: "#FFD700",
    paddingHorizontal: 25,
    paddingVertical: 13,
    borderRadius: 9,
  },

  buttonText: {
    color: "#080D0B",
    fontWeight: "bold",
  },

  backButton: {
    padding: 12,
    alignItems: "center",
  },

  backText: {
    color: "#AAAAAA",
  },
});
