
import { useEffect, useState } from "react";

import {
    ActivityIndicator,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import {
    useLocalSearchParams,
    useRouter,
} from "expo-router";

import {
    getOrders,
    Order,
} from "../storage/orders";

export default function OrderConfirmationScreen() {
  const router = useRouter();

  const { orderNumber } = useLocalSearchParams<{
    orderNumber: string;
  }>();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrder();
  }, [orderNumber]);

  const loadOrder = async () => {
    try {
      const orders = await getOrders();

      const foundOrder = orders.find(
        (item) => item.orderNumber === orderNumber
      );

      setOrder(foundOrder ?? null);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#FFD700" size="large" />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Order Not Found</Text>

        <TouchableOpacity
          style={styles.button}
          onPress={() => router.replace("/")}
        >
          <Text style={styles.buttonText}>Go Home</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.successIcon}>✓</Text>

        <Text style={styles.title}>
          Order Received!
        </Text>

        <Text style={styles.subtitle}>
          Thank you for ordering with GeraldZone.
        </Text>

        <View style={styles.card}>
          <Text style={styles.label}>Order Number</Text>

          <Text style={styles.orderNumber}>
            {order.orderNumber}
          </Text>

          <View style={styles.divider} />

          <Text style={styles.label}>Order Status</Text>

          <Text style={styles.status}>
            {order.status}
          </Text>

          <View style={styles.divider} />

          <Text style={styles.label}>Payment Method</Text>

          <Text style={styles.value}>
            {order.paymentMethod === "gcash"
              ? "GCash"
              : "ATM / Debit Card"}
          </Text>

          <View style={styles.divider} />

          <Text style={styles.label}>Total Amount</Text>

          <Text style={styles.total}>
            ₱{order.total.toFixed(2)}
          </Text>
        </View>

        <Text style={styles.notice}>
          Demo order lamang ito. Hindi pa napoproseso ang
          totoong payment. Ang status ay mananatiling
          Pending Payment hanggang ma-integrate ang payment gateway.
        </Text>

        <TouchableOpacity
          style={styles.button}
          onPress={() => router.replace("/order-history")}
        >
          <Text style={styles.buttonText}>
            View Order History
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.replace("/")}
        >
          <Text style={styles.secondaryButtonText}>
            Back to Home
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#080D0B",
    justifyContent: "center",
    padding: 20,
  },

  center: {
    flex: 1,
    backgroundColor: "#080D0B",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },

  content: {
    width: "100%",
  },

  successIcon: {
    color: "#FFD700",
    fontSize: 65,
    textAlign: "center",
    marginBottom: 10,
  },

  title: {
    color: "#FFD700",
    fontSize: 27,
    fontWeight: "bold",
    textAlign: "center",
  },

  subtitle: {
    color: "#AAAAAA",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 25,
  },

  card: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#34483A",
    borderRadius: 15,
    padding: 20,
  },

  label: {
    color: "#999999",
    fontSize: 13,
    marginBottom: 6,
  },

  orderNumber: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "bold",
  },

  status: {
    color: "#FFD700",
    fontSize: 17,
    fontWeight: "bold",
  },

  value: {
    color: "#FFFFFF",
    fontSize: 16,
  },

  total: {
    color: "#FFD700",
    fontSize: 25,
    fontWeight: "bold",
  },

  divider: {
    height: 1,
    backgroundColor: "#34483A",
    marginVertical: 15,
  },

  notice: {
    color: "#D8B75A",
    fontSize: 12,
    lineHeight: 19,
    textAlign: "center",
    marginVertical: 18,
  },

  button: {
    backgroundColor: "#FFD700",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
  },

  buttonText: {
    color: "#080D0B",
    fontWeight: "bold",
    fontSize: 15,
  },

  secondaryButton: {
    padding: 15,
    alignItems: "center",
  },

  secondaryButtonText: {
    color: "#AAAAAA",
  },
});
