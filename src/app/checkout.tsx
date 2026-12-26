
import { useCallback, useEffect, useState } from "react";

import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useRouter } from "expo-router";

import {
  CartItem,
  clearCart,
  getCart,
} from "../storage/cart";

import { supabase } from "../lib/supabase";

type PaymentMethod = "gcash" | "card";

const DELIVERY_FEE = 50;

const parsePrice = (price: string): number => {
  const cleaned = price.replace(/[^0-9.]/g, "");
  const amount = Number(cleaned);

  return Number.isFinite(amount) ? amount : 0;
};

export default function CheckoutScreen() {
  const router = useRouter();

  const [items, setItems] = useState<CartItem[]>([]);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("gcash");

  const [loading, setLoading] = useState(false);

    const loadCart = useCallback(async () => {
    try {
      const cartItems = await getCart();
      setItems(cartItems);
    } catch {
      Alert.alert("Error", "Hindi ma-load ang cart.");
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadCart());
  }, [loadCart]);

  const subtotal = items.reduce((sum, item) => {
    return sum + parsePrice(item.price) * item.quantity;
  }, 0);

  const deliveryFee = items.length > 0 ? DELIVERY_FEE : 0;
  const total = subtotal + deliveryFee;

  
  const handlePlaceOrder = async () => {
    if (loading) {
      return;
    }

    if (items.length === 0) {
      Alert.alert("Empty Cart", "Walang laman ang iyong cart.");
      return;
    }

    if (!fullName.trim()) {
      Alert.alert("Required", "Ilagay ang iyong buong pangalan.");
      return;
    }

    if (!phone.trim()) {
      Alert.alert("Required", "Ilagay ang contact number.");
      return;
    }

    if (!/^[0-9+\-\s()]{7,20}$/.test(phone.trim())) {
      Alert.alert("Invalid Number", "Pakisuri ang contact number.");
      return;
    }

    if (!address.trim()) {
      Alert.alert("Required", "Ilagay ang delivery address.");
      return;
    }

    try {
      setLoading(true);

      // Send only actual Supabase meal IDs and quantities.
      // Prices are calculated securely inside PostgreSQL.
      const orderItems = items.map((item) => ({
        meal_id: item.id,
        quantity: item.quantity,
      }));

      const { data, error } = await supabase.rpc("place_order", {
        p_customer_name: fullName.trim(),
        p_phone: phone.trim(),
        p_address: address.trim(),
        p_payment_method: paymentMethod,
        p_delivery_fee: DELIVERY_FEE,
        p_items: orderItems,
      });

      if (error) {
        throw error;
      }

      const result = data as {
        success?: boolean;
        order_id?: string;
        subtotal?: number;
        delivery_fee?: number;
        total?: number;
        status?: string;
      } | null;

      if (!result?.success || !result.order_id) {
        throw new Error("Invalid order response from the server.");
      }

      // Clear the local cart after the database confirms the order.
      try {
        await clearCart();
      } catch (cartError) {
        console.error("Cart clearing error:", cartError);
      }

      // Open confirmation using the permanent Supabase order ID.
      router.replace({
        pathname: "/order-confirmation",
        params: {
          orderId: result.order_id,
        },
      });

    } catch (error: any) {
      console.error("Checkout error:", error);

      Alert.alert(
        "Checkout Error",
        error?.message || "Hindi na-save ang order. Pakisubukan ulit."
      );
    } finally {
      setLoading(false);
    }
  };


  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.title}>Checkout</Text>

      <Text style={styles.subtitle}>
        Complete your order details
      </Text>

      {/* CUSTOMER DETAILS */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          Customer Details
        </Text>

        <Text style={styles.label}>Full Name</Text>

        <TextInput
          style={styles.input}
          placeholder="Enter your full name"
          placeholderTextColor="#777"
          value={fullName}
          onChangeText={setFullName}
        />

        <Text style={styles.label}>Contact Number</Text>

        <TextInput
          style={styles.input}
          placeholder="09XXXXXXXXX"
          placeholderTextColor="#777"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
        />

        <Text style={styles.label}>
          Delivery Address
        </Text>

        <TextInput
          style={[styles.input, styles.addressInput]}
          placeholder="House number, street, barangay, city"
          placeholderTextColor="#777"
          multiline
          textAlignVertical="top"
          value={address}
          onChangeText={setAddress}
        />
      </View>

      {/* PAYMENT METHOD */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          Payment Method
        </Text>

        <TouchableOpacity
          style={[
            styles.paymentOption,
            paymentMethod === "gcash" &&
              styles.selectedPayment,
          ]}
          onPress={() => setPaymentMethod("gcash")}
        >
          <View>
            <Text style={styles.paymentTitle}>
              GCash
            </Text>
            <Text style={styles.paymentDescription}>
              Pay using GCash
            </Text>
          </View>

          <Text style={styles.radio}>
            {paymentMethod === "gcash" ? "●" : "○"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.paymentOption,
            paymentMethod === "card" &&
              styles.selectedPayment,
          ]}
          onPress={() => setPaymentMethod("card")}
        >
          <View>
            <Text style={styles.paymentTitle}>
              ATM / Debit Card
            </Text>
            <Text style={styles.paymentDescription}>
              Pay using your debit card
            </Text>
          </View>

          <Text style={styles.radio}>
            {paymentMethod === "card" ? "●" : "○"}
          </Text>
        </TouchableOpacity>

        <Text style={styles.demoNotice}>
          Demo mode: wala pang totoong payment transaction.
        </Text>
      </View>

      {/* ORDER SUMMARY */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          Order Summary
        </Text>

        {items.map((item) => (
          <View
            key={item.id}
            style={styles.summaryRow}
          >
            <Text style={styles.summaryText}>
              {item.name} x {item.quantity}
            </Text>

            <Text style={styles.summaryText}>
              ₱{(
                parsePrice(item.price) * item.quantity
              ).toFixed(2)}
            </Text>
          </View>
        ))}

        <View style={styles.divider} />

        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>
            Subtotal
          </Text>

          <Text style={styles.summaryText}>
            ₱{subtotal.toFixed(2)}
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>
            Delivery Fee
          </Text>

          <Text style={styles.summaryText}>
            ₱{deliveryFee.toFixed(2)}
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.summaryRow}>
          <Text style={styles.totalLabel}>
            Total
          </Text>

          <Text style={styles.totalPrice}>
            ₱{total.toFixed(2)}
          </Text>
        </View>
      </View>

      {/* PLACE ORDER */}
      <TouchableOpacity
        style={[
          styles.checkoutButton,
          loading && styles.disabledButton,
        ]}
        onPress={handlePlaceOrder}
        disabled={loading}
      >
        <Text style={styles.checkoutButtonText}>
          {loading ? "Processing..." : "Place Order"}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.back()}
      >
        <Text style={styles.backButtonText}>
          Back to Cart
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#080D0B",
  },

  content: {
    padding: 20,
    paddingBottom: 40,
  },

  title: {
    color: "#FFD700",
    fontSize: 28,
    fontWeight: "bold",
  },

  subtitle: {
    color: "#AAAAAA",
    marginTop: 5,
    marginBottom: 22,
  },

  card: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#26382D",
    borderRadius: 15,
    padding: 16,
    marginBottom: 18,
  },

  sectionTitle: {
    color: "#FFD700",
    fontSize: 19,
    fontWeight: "bold",
    marginBottom: 16,
  },

  label: {
    color: "#FFFFFF",
    marginBottom: 8,
    marginTop: 10,
  },

  input: {
    backgroundColor: "#17221B",
    color: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#34483A",
    borderRadius: 9,
    padding: 13,
    fontSize: 14,
  },

  addressInput: {
    minHeight: 90,
  },

  paymentOption: {
    backgroundColor: "#17221B",
    borderWidth: 1,
    borderColor: "#34483A",
    borderRadius: 10,
    padding: 15,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  selectedPayment: {
    borderColor: "#FFD700",
    backgroundColor: "#202B1D",
  },

  paymentTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },

  paymentDescription: {
    color: "#999999",
    fontSize: 12,
    marginTop: 5,
  },

  radio: {
    color: "#FFD700",
    fontSize: 24,
  },

  demoNotice: {
    color: "#E5B84B",
    fontSize: 12,
    marginTop: 5,
  },

  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 8,
  },

  summaryText: {
    color: "#CCCCCC",
    fontSize: 14,
    flexShrink: 1,
  },

  divider: {
    height: 1,
    backgroundColor: "#34483A",
    marginVertical: 12,
  },

  totalLabel: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
  },

  totalPrice: {
    color: "#FFD700",
    fontSize: 19,
    fontWeight: "bold",
  },

  checkoutButton: {
    backgroundColor: "#FFD700",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 5,
  },

  disabledButton: {
    opacity: 0.6,
  },

  checkoutButtonText: {
    color: "#080D0B",
    fontWeight: "bold",
    fontSize: 16,
  },

  backButton: {
    padding: 15,
    alignItems: "center",
  },

  backButtonText: {
    color: "#AAAAAA",
  },
});
