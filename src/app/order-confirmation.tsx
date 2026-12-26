
import { useCallback, useEffect, useState } from "react";

import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  useLocalSearchParams,
  useRouter,
} from "expo-router";

import { supabase } from "../lib/supabase";

interface SupabaseOrder {
  id: string;
  payment_method: string;
  total: number;
  status: string;
}

const TRACKING_STEPS = [
  "Pending",
  "Processing",
  "Completed",
];

export default function OrderConfirmationScreen() {
  const router = useRouter();

  const { orderId } = useLocalSearchParams<{
    orderId: string;
  }>();

  const [order, setOrder] =
    useState<SupabaseOrder | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // LOAD ORDER FROM SUPABASE
  const loadOrder = useCallback(
    async (showLoader = false) => {
      try {
        if (showLoader) {
          setLoading(true);
        }

        setErrorMessage("");

        if (!orderId || typeof orderId !== "string") {
          throw new Error("Missing order reference.");
        }

        const { data, error } = await supabase
          .from("orders")
          .select("id, payment_method, total, status")
          .eq("id", orderId)
          .single();

        if (error) throw error;

        setOrder(data as SupabaseOrder);
      } catch (error: any) {
        console.error("Order tracking error:", error);

        setErrorMessage(
          error?.message || "Unable to load order details."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [orderId]
  );

  
  // INITIAL LOAD + SUPABASE REALTIME + FALLBACK REFRESH
  useEffect(() => {
    void Promise.resolve().then(() => loadOrder(true));

    if (!orderId || typeof orderId !== "string") {
      return;
    }

    // LISTEN FOR ORDER STATUS CHANGES
    const channel = supabase
      .channel(`order-tracking-${orderId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `id=eq.${orderId}`,
        },
        (payload) => {
          console.log("Live order update:", payload.new);

          setOrder(payload.new as SupabaseOrder);
          setErrorMessage("");
        }
      )
      .subscribe((status) => {
        console.log("Order Realtime Status:", status);
      });

    // KEEP 10-SECOND FALLBACK REFRESH
    const interval = setInterval(() => {
      loadOrder(false);
    }, 10000);

    // CLEANUP
    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [loadOrder, orderId]);


  // MANUAL REFRESH
  const refreshOrder = async () => {
    setRefreshing(true);
    await loadOrder(false);
  };

  const currentStatus =
    order?.status.toLowerCase() ?? "";

  const currentStep =
    TRACKING_STEPS.findIndex(
      (step) => step.toLowerCase() === currentStatus
    );

  const isCancelled = currentStatus === "cancelled";

  // LOADING SCREEN
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#FFD700" size="large" />

        <Text style={styles.loadingText}>
          Loading order tracking...
        </Text>
      </View>
    );
  }

  // ERROR / ORDER NOT FOUND
  if (!order) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>
          Order Not Found
        </Text>

        <Text style={styles.errorText}>
          {errorMessage || "Unable to find this order."}
        </Text>

        <TouchableOpacity
          style={styles.button}
          onPress={() => router.replace("/")}
        >
          <Text style={styles.buttonText}>
            Go Home
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.content}>
        <Text style={styles.successIcon}>
          {isCancelled ? "✕" : "✓"}
        </Text>

        <Text style={styles.title}>
          {isCancelled
            ? "Order Cancelled"
            : "Order Received!"}
        </Text>

        <Text style={styles.subtitle}>
          {isCancelled
            ? "This order has been cancelled."
            : "Thank you for ordering with GeraldZone."}
        </Text>

        {/* ORDER DETAILS */}
        <View style={styles.card}>
          <Text style={styles.label}>
            Order Number
          </Text>

          <Text style={styles.orderNumber}>
            {order.id}
          </Text>

          <View style={styles.divider} />

          <Text style={styles.label}>
            Order Status
          </Text>

          <Text
            style={[
              styles.status,
              isCancelled && styles.cancelledStatus,
            ]}
          >
            {order.status.toUpperCase()}
          </Text>

          <View style={styles.divider} />

          <Text style={styles.label}>
            Payment Method
          </Text>

          <Text style={styles.value}>
            {order.payment_method === "gcash"
              ? "GCash"
              : "ATM / Debit Card"}
          </Text>

          <View style={styles.divider} />

          <Text style={styles.label}>
            Total Amount
          </Text>

          <Text style={styles.total}>
            ₱{Number(order.total).toFixed(2)}
          </Text>
        </View>

        {/* ORDER TRACKING */}
        {!isCancelled && (
          <View style={styles.trackingCard}>
            <Text style={styles.trackingTitle}>
              Order Tracking
            </Text>

            {TRACKING_STEPS.map((step, index) => {
              const completed =
                currentStep >= index;

              const active =
                currentStep === index;

              return (
                <View
                  key={step}
                  style={styles.stepRow}
                >
                  <View style={styles.stepIndicator}>
                    <View
                      style={[
                        styles.stepCircle,
                        completed && styles.completedCircle,
                      ]}
                    >
                      <Text
                        style={[
                          styles.stepNumber,
                          completed && styles.completedNumber,
                        ]}
                      >
                        {completed ? "✓" : index + 1}
                      </Text>
                    </View>

                    {index !== TRACKING_STEPS.length - 1 && (
                      <View
                        style={[
                          styles.stepLine,
                          currentStep > index &&
                            styles.completedLine,
                        ]}
                      />
                    )}
                  </View>

                  <View style={styles.stepContent}>
                    <Text
                      style={[
                        styles.stepTitle,
                        completed && styles.activeStepTitle,
                      ]}
                    >
                      {step}
                    </Text>

                    <Text style={styles.stepDescription}>
                      {index === 0
                        ? "Your order has been received."
                        : index === 1
                        ? "Your order is being prepared."
                        : "Your order has been completed."}
                    </Text>

                    {active && (
                      <Text style={styles.currentLabel}>
                        CURRENT STATUS
                      </Text>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {isCancelled && (
          <View style={styles.cancelledCard}>
            <Text style={styles.cancelledTitle}>
              Order Cancelled
            </Text>

            <Text style={styles.cancelledDescription}>
              This order is no longer being processed.
            </Text>
          </View>
        )}

        <Text style={styles.notice}>
          Payment is currently in demo mode. Real payment
          processing will be available after payment gateway
          integration.
        </Text>

        {/* REFRESH */}
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={refreshOrder}
          disabled={refreshing}
        >
          {refreshing ? (
            <ActivityIndicator color="#FFD700" />
          ) : (
            <Text style={styles.refreshText}>
              ↻ Refresh Order Status
            </Text>
          )}
        </TouchableOpacity>

        <Text style={styles.refreshNote}>
          Live updates enabled. Automatic fallback refresh every 10 seconds.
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#080D0B",
  },

  scrollContent: {
    flexGrow: 1,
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
    maxWidth: 550,
    alignSelf: "center",
  },

  loadingText: {
    color: "#AAAAAA",
    marginTop: 12,
    fontSize: 12,
  },

  errorText: {
    color: "#AAAAAA",
    textAlign: "center",
    marginVertical: 15,
  },

  successIcon: {
    color: "#FFD700",
    fontSize: 60,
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
    fontSize: 14,
    fontWeight: "bold",
  },

  status: {
    color: "#FFD700",
    fontSize: 17,
    fontWeight: "bold",
  },

  cancelledStatus: {
    color: "#FF7070",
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

  trackingCard: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#34483A",
    borderRadius: 15,
    padding: 20,
    marginTop: 18,
  },

  trackingTitle: {
    color: "#FFD700",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 22,
  },

  stepRow: {
    flexDirection: "row",
    minHeight: 85,
  },

  stepIndicator: {
    alignItems: "center",
    width: 38,
  },

  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#666666",
    alignItems: "center",
    justifyContent: "center",
  },

  completedCircle: {
    backgroundColor: "#FFD700",
    borderColor: "#FFD700",
  },

  stepNumber: {
    color: "#AAAAAA",
    fontSize: 12,
    fontWeight: "bold",
  },

  completedNumber: {
    color: "#080D0B",
  },

  stepLine: {
    width: 2,
    height: 48,
    backgroundColor: "#444444",
  },

  completedLine: {
    backgroundColor: "#FFD700",
  },

  stepContent: {
    flex: 1,
    paddingLeft: 12,
    paddingTop: 3,
  },

  stepTitle: {
    color: "#888888",
    fontSize: 15,
    fontWeight: "bold",
  },

  activeStepTitle: {
    color: "#FFD700",
  },

  stepDescription: {
    color: "#999999",
    fontSize: 11,
    marginTop: 5,
  },

  currentLabel: {
    color: "#FFD700",
    fontSize: 9,
    fontWeight: "bold",
    marginTop: 5,
  },

  cancelledCard: {
    backgroundColor: "#251414",
    borderWidth: 1,
    borderColor: "#8A3434",
    borderRadius: 15,
    padding: 20,
    marginTop: 18,
  },

  cancelledTitle: {
    color: "#FF7070",
    fontSize: 17,
    fontWeight: "bold",
  },

  cancelledDescription: {
    color: "#AAAAAA",
    fontSize: 12,
    marginTop: 8,
  },

  notice: {
    color: "#D8B75A",
    fontSize: 12,
    lineHeight: 19,
    textAlign: "center",
    marginVertical: 18,
  },

  refreshButton: {
    backgroundColor: "#1A1912",
    height: 42,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "#FFD700",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },

  refreshText: {
    color: "#FFD700",
    fontSize: 12,
    fontWeight: "bold",
  },

  refreshNote: {
    color: "#777777",
    fontSize: 10,
    textAlign: "center",
    marginBottom: 18,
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
