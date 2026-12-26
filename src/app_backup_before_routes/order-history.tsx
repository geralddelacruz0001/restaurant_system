
import { useCallback, useState } from "react";

import {
    ActivityIndicator,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import {
    useFocusEffect,
    useRouter,
} from "expo-router";

import {
    getOrders,
    Order,
} from "../storage/orders";

export default function OrderHistoryScreen() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = async () => {
    try {
      const data = await getOrders();
      setOrders(data);
    } catch (error) {
      console.error("Error loading order history:", error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadOrders();
    }, [])
  );

  const renderOrder = ({ item }: { item: Order }) => {
    const date = new Date(item.createdAt).toLocaleString();

    return (
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.orderNumber}>
            {item.orderNumber}
          </Text>

          <Text style={styles.status}>
            {item.status}
          </Text>
        </View>

        <Text style={styles.customer}>
          {item.customer.fullName}
        </Text>

        <Text style={styles.details}>
          {item.items.length} item type(s)
        </Text>

        <Text style={styles.details}>
          Payment:{" "}
          {item.paymentMethod === "gcash"
            ? "GCash"
            : "ATM / Debit Card"}
        </Text>

        <Text style={styles.details}>
          Date: {date}
        </Text>

        <View style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.totalLabel}>Total</Text>

          <Text style={styles.total}>
            ₱{item.total.toFixed(2)}
          </Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#FFD700" size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Order History</Text>

      <Text style={styles.subtitle}>
        Your previous orders
      </Text>

      {orders.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>📦</Text>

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
          keyExtractor={(item) => item.orderNumber}
          renderItem={renderOrder}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.back()}
      >
        <Text style={styles.backText}>Back</Text>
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
    fontSize: 15,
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
