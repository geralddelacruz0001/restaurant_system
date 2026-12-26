
import { supabase } from "@/lib/supabase";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Link } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type OrderRecord = {
  total: number | string | null;
  status: string | null;
  created_at: string;
};

type SalesDay = {
  label: string;
  amount: number;
};

type DashboardData = {
  totalMeals: number;
  totalOrders: number;
  totalCustomers: number;
  totalRevenue: number;
  pendingOrders: number;
  processingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  weeklySales: SalesDay[];
};

const REVENUE_STATUSES = ["paid", "processing", "completed"];

const EMPTY_DASHBOARD: DashboardData = {
  totalMeals: 0,
  totalOrders: 0,
  totalCustomers: 0,
  totalRevenue: 0,
  pendingOrders: 0,
  processingOrders: 0,
  completedOrders: 0,
  cancelledOrders: 0,
  weeklySales: [],
};

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 0,
  }).format(amount);
};

const getLocalDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export default function AdminDashboard() {
  const [dashboard, setDashboard] =
    useState<DashboardData>(EMPTY_DASHBOARD);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      setErrorMessage("");

      // 1. Kunin ang exact counts mula sa Supabase.
      const [
        mealsResult,
        ordersCountResult,
        customersResult,
      ] = await Promise.all([
        supabase
          .from("meals")
          .select("id", { count: "exact", head: true }),

        supabase
          .from("orders")
          .select("id", { count: "exact", head: true }),

        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", "user"),
      ]);

      if (mealsResult.error) throw mealsResult.error;
      if (ordersCountResult.error) throw ordersCountResult.error;
      if (customersResult.error) throw customersResult.error;

      // 2. Kunin ang lahat ng orders nang naka-page.
      // Para hindi lang unang 1,000 records ang mabilang.
      const allOrders: OrderRecord[] = [];
      const pageSize = 1000;
      let from = 0;

      while (true) {
        const { data, error } = await supabase
          .from("orders")
          .select("total, status, created_at")
          .range(from, from + pageSize - 1);

        if (error) throw error;

        const page = (data ?? []) as OrderRecord[];

        allOrders.push(...page);

        if (page.length < pageSize) {
          break;
        }

        from += pageSize;
      }

      // 3. Bilangin ang orders ayon sa status.
      let totalRevenue = 0;
      let pendingOrders = 0;
      let processingOrders = 0;
      let completedOrders = 0;
      let cancelledOrders = 0;

      allOrders.forEach((order) => {
        const status = (order.status ?? "").toLowerCase();

        if (status === "pending") {
          pendingOrders++;
        }

        if (status === "processing") {
          processingOrders++;
        }

        if (status === "completed") {
          completedOrders++;
        }

        if (status === "cancelled") {
          cancelledOrders++;
        }

        // Revenue lang mula sa paid, processing at completed.
        // Hindi kasama ang pending at cancelled.
        if (REVENUE_STATUSES.includes(status)) {
          totalRevenue += Number(order.total) || 0;
        }
      });

      // 4. Gumawa ng sales data para sa nakaraang 7 araw.
      const today = new Date();
      const salesMap = new Map<string, number>();

      const weeklySales: SalesDay[] = [];

      for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setHours(0, 0, 0, 0);
        date.setDate(date.getDate() - i);

        const key = getLocalDateKey(date);

        salesMap.set(key, 0);

        weeklySales.push({
          label: date.toLocaleDateString("en-PH", {
            weekday: "short",
          }),
          amount: 0,
        });
      }

      allOrders.forEach((order) => {
        const status = (order.status ?? "").toLowerCase();

        if (!REVENUE_STATUSES.includes(status)) {
          return;
        }

        const orderDate = new Date(order.created_at);

        if (Number.isNaN(orderDate.getTime())) {
          return;
        }

        const key = getLocalDateKey(orderDate);

        if (salesMap.has(key)) {
          const currentAmount = salesMap.get(key) ?? 0;

          salesMap.set(
            key,
            currentAmount + (Number(order.total) || 0)
          );
        }
      });

      let index = 0;

      for (const amount of salesMap.values()) {
        weeklySales[index].amount = amount;
        index++;
      }

      // 5. I-update ang dashboard.
      setDashboard({
        totalMeals: mealsResult.count ?? 0,
        totalOrders: ordersCountResult.count ?? 0,
        totalCustomers: customersResult.count ?? 0,
        totalRevenue,
        pendingOrders,
        processingOrders,
        completedOrders,
        cancelledOrders,
        weeklySales,
      });
    } catch (error) {
      console.error("Admin Dashboard Error:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load dashboard data."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial loading at automatic refresh kapag may database changes.
  useEffect(() => {
    void Promise.resolve().then(() => loadDashboard());

    const channel = supabase
      .channel("geraldzone-admin-dashboard")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "meals",
        },
        () => {
          void loadDashboard();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
        },
        () => {
          void loadDashboard();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "profiles",
        },
        () => {
          void loadDashboard();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadDashboard]);

  const handleRefresh = () => {
    setRefreshing(true);
    void loadDashboard();
  };

  const maxSales = Math.max(
    ...dashboard.weeklySales.map((day) => day.amount),
    1
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor="#FFD700"
          colors={["#FFD700"]}
        />
      }
    >
      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>ZONE</Text>

          <Text style={styles.title}>Admin Dashboard</Text>

          <Text style={styles.subtitle}>
            Welcome to your management workspace.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={handleRefresh}
        >
          <Ionicons
            name="refresh"
            size={21}
            color="#FFD700"
          />
        </TouchableOpacity>
      </View>

      {/* ERROR MESSAGE */}
      {!!errorMessage && (
        <View style={styles.errorBox}>
          <Ionicons
            name="alert-circle-outline"
            size={22}
            color="#FF7777"
          />

          <View style={styles.errorContent}>
            <Text style={styles.errorTitle}>
              Dashboard loading failed
            </Text>

            <Text style={styles.errorText}>
              {errorMessage}
            </Text>

            <TouchableOpacity onPress={handleRefresh}>
              <Text style={styles.retryText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* LOADING */}
      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator
            size="large"
            color="#FFD700"
          />

          <Text style={styles.loadingText}>
            Loading dashboard data...
          </Text>
        </View>
      )}

      {/* STATISTICS */}
      <View style={styles.statsContainer}>
        
        <StatCard
          icon="restaurant-outline"
          label="TOTAL MEALS"
          value={dashboard.totalMeals.toLocaleString()}
          note="All meals in database"
        />

        <StatCard
          icon="receipt-outline"
          label="TOTAL ORDERS"
          value={dashboard.totalOrders.toLocaleString()}
          note="All recorded orders"
        />

        <StatCard
          icon="wallet-outline"
          label="TOTAL REVENUE"
          value={formatCurrency(dashboard.totalRevenue)}
          note="Paid, processing and completed"
          smallValue
        />

        <StatCard
          icon="people-outline"
          label="CUSTOMERS"
          value={dashboard.totalCustomers.toLocaleString()}
          note="Registered customer accounts"
        />
      </View>

      {/* ORDER STATUS */}
      <Text style={styles.sectionTitle}>
        Order Overview
      </Text>

      <View style={styles.statusContainer}>
        <StatusCard
          label="Pending"
          value={dashboard.pendingOrders}
          color="#E6B84A"
          icon="time-outline"
        />

        <StatusCard
          label="Processing"
          value={dashboard.processingOrders}
          color="#64B5F6"
          icon="sync-outline"
        />

        <StatusCard
          label="Completed"
          value={dashboard.completedOrders}
          color="#66BB6A"
          icon="checkmark-circle-outline"
        />

        <StatusCard
          label="Cancelled"
          value={dashboard.cancelledOrders}
          color="#EF5350"
          icon="close-circle-outline"
        />
      </View>

      

      {/* SALES ANALYTICS */}
      <Text style={styles.sectionTitle}>
        Sales Analytics
      </Text>

      <View style={styles.analyticsCard}>
        <Text style={styles.analyticsTitle}>
          Last 7 Days
        </Text>

        <Text style={styles.analyticsSubtitle}>
          Revenue from paid, processing and completed orders
        </Text>


        {dashboard.weeklySales.length > 0 ? (
          <View style={styles.chartContainer}>
            {dashboard.weeklySales.map((day, index) => {
              const barHeight =
                day.amount > 0
                  ? Math.max((day.amount / maxSales) * 115, 5)
                  : 3;

              return (
                <View
                  key={`${day.label}-${index}`}
                  style={styles.chartColumn}
                >
                  <Text style={styles.barValue}>
                    {day.amount > 0
                      ? formatCurrency(day.amount)
                      : "₱0"}
                  </Text>

                  <View style={styles.barArea}>
                    <View
                      style={[
                        styles.bar,
                        {
                          height: barHeight,
                          opacity: day.amount > 0 ? 1 : 0.3,
                        },
                      ]}
                    />
                  </View>

                  <Text style={styles.dayLabel}>
                    {day.label}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={styles.emptyText}>
            No sales data available.
          </Text>
        )}
      </View>

      {/* QUICK ACTIONS */}
      <Text style={styles.sectionTitle}>
        Quick Actions
      </Text>

      <Link href="/admin/add-meal" asChild>
        <TouchableOpacity style={styles.actionButton}>
          <Ionicons
            name="add-circle-outline"
            size={21}
            color="#FFD700"
          />

          <Text style={styles.actionText}>
            Add New Meal
          </Text>

          <Ionicons
            name="chevron-forward"
            size={19}
            color="#FFD700"
          />
        </TouchableOpacity>
      </Link>

      <Link href="/admin/meals" asChild>
        <TouchableOpacity style={styles.actionButton}>
          <Ionicons
            name="restaurant-outline"
            size={21}
            color="#FFD700"
          />

          <Text style={styles.actionText}>
            View All Meals
          </Text>

          <Ionicons
            name="chevron-forward"
            size={19}
            color="#FFD700"
          />
        </TouchableOpacity>
            </Link>

      <Link href="/admin/schedules" asChild>
        <TouchableOpacity style={styles.actionButton}>
          <Ionicons
            name="calendar-outline"
            size={21}
            color="#FFD700"
          />
          <Text style={styles.actionText}>
            Staff Schedules
          </Text>
          <Ionicons
            name="chevron-forward"
            size={19}
            color="#FFD700"
          />
        </TouchableOpacity>
      </Link>

      {/* FOOTER */}
      <View style={styles.notice}>
        <Text style={styles.noticeTitle}>
          Admin Workspace
        </Text>

        <Text style={styles.noticeText}>
          Dashboard statistics are connected to Supabase.
          Pull down to refresh or wait for database changes
          to update the dashboard automatically.
        </Text>
      </View>
    </ScrollView>
  );
}

// REUSABLE STATISTICS CARD
function StatCard({
  icon,
  label,
  value,
  note,
  smallValue = false,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  value: string;
  note: string;
  smallValue?: boolean;
}) {
  return (
    <View style={styles.statCard}>
      <View style={styles.statHeader}>
        <Text style={styles.statLabel}>{label}</Text>

        <Ionicons
          name={icon}
          size={19}
          color="#FFD700"
        />
      </View>

      <Text
        style={[
          styles.statNumber,
          smallValue && styles.smallStatNumber,
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>

      <Text style={styles.statNote}>{note}</Text>
    </View>
  );
}

// REUSABLE ORDER STATUS CARD
function StatusCard({
  label,
  value,
  color,
  icon,
}: {
  label: string;
  value: number;
  color: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
}) {
  return (
    <View style={styles.statusCard}>
      <Ionicons name={icon} size={21} color={color} />

      <Text style={[styles.statusNumber, { color }]}>
        {value}
      </Text>

      <Text style={styles.statusLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#080D0B",
  },

  content: {
    padding: 20,
    paddingBottom: 45,
  },

  header: {
    marginTop: 35,
    marginBottom: 25,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  brand: {
    color: "#FFD700",
    fontSize: 12,
    fontWeight: "bold",
    letterSpacing: 3,
  },

  title: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "bold",
    marginTop: 12,
  },

  subtitle: {
    color: "#999999",
    fontSize: 13,
    marginTop: 7,
  },

  refreshButton: {
    backgroundColor: "#1A1912",
    width: 42,
    height: 42,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "#FFD700",
    alignItems: "center",
    justifyContent: "center",
  },

  loadingContainer: {
    alignItems: "center",
    padding: 25,
  },

  loadingText: {
    color: "#AAAAAA",
    marginTop: 10,
    fontSize: 12,
  },

  statsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },

  statCard: {
    width: "48%",
    flexGrow: 1,
    flexBasis: "45%",
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 15,
    padding: 15,
    minHeight: 125,
  },

  statHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  statLabel: {
    color: "#999999",
    fontSize: 10,
    fontWeight: "bold",
  },

  statNumber: {
    color: "#FFD700",
    fontSize: 27,
    fontWeight: "bold",
    marginTop: 12,
  },

  smallStatNumber: {
    fontSize: 20,
  },

  statNote: {
    color: "#777777",
    fontSize: 9,
    marginTop: 5,
  },

  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
    marginTop: 30,
    marginBottom: 15,
  },

  statusContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },

  statusCard: {
    flexGrow: 1,
    flexBasis: "45%",
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 13,
    padding: 14,
    minHeight: 105,
  },

  statusNumber: {
    fontSize: 22,
    fontWeight: "bold",
    marginTop: 7,
  },

  statusLabel: {
    color: "#AAAAAA",
    fontSize: 11,
    marginTop: 3,
  },

  analyticsCard: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 15,
    padding: 16,
  },

  analyticsTitle: {
    color: "#FFD700",
    fontSize: 15,
    fontWeight: "bold",
  },

  analyticsSubtitle: {
    color: "#888888",
    fontSize: 10,
    marginTop: 5,
    lineHeight: 16,
  },

  chartContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 25,
    minHeight: 165,
  },

  chartColumn: {
    flex: 1,
    alignItems: "center",
    minWidth: 0,
  },

  barValue: {
    color: "#AAAAAA",
    fontSize: 8,
    marginBottom: 5,
  },

  barArea: {
    height: 120,
    justifyContent: "flex-end",
    alignItems: "center",
    width: "100%",
  },

  bar: {
    width: "55%",
    maxWidth: 27,
    backgroundColor: "#FFD700",
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },

  dayLabel: {
    color: "#AAAAAA",
    fontSize: 10,
    marginTop: 8,
  },

  emptyText: {
    color: "#888888",
    fontSize: 12,
    marginTop: 25,
    textAlign: "center",
  },

  actionButton: {
    backgroundColor: "#1A1912",
    borderWidth: 1,
    borderColor: "#FFD700",
    borderRadius: 30,
    paddingVertical: 14,
    paddingHorizontal: 18,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  actionText: {
    color: "#FFD700",
    fontSize: 13,
    fontWeight: "bold",
    flex: 1,
    marginLeft: 12,
  },

  notice: {
    backgroundColor: "#101914",
    borderRadius: 12,
    padding: 16,
    marginTop: 15,
    marginBottom: 35,
  },

  noticeTitle: {
    color: "#FFD700",
    fontSize: 13,
    fontWeight: "bold",
    marginBottom: 8,
  },

  noticeText: {
    color: "#AAAAAA",
    fontSize: 12,
    lineHeight: 19,
  },

  errorBox: {
    backgroundColor: "#241313",
    borderColor: "#743333",
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 18,
    flexDirection: "row",
    gap: 10,
  },

  errorContent: {
    flex: 1,
  },

  errorTitle: {
    color: "#FF7777",
    fontWeight: "bold",
    fontSize: 13,
  },

  errorText: {
    color: "#D9AAAA",
    fontSize: 11,
    marginTop: 5,
    lineHeight: 17,
  },


  retryText: {
    color: "#FFD700",
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 10,
  },
});
