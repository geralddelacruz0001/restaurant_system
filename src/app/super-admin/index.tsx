import { router } from "expo-router";

import React, {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import Ionicons from "@expo/vector-icons/Ionicons";
import { supabase } from "../../lib/supabase";

type OrderRecord = {
  total: number | string | null;
  status: string | null;
};

type DashboardData = {
  customers: number;
  admins: number;
  meals: number;
  orders: number;
  revenue: number;
  pending: number;
  processing: number;
  completed: number;
  cancelled: number;
  paid: number;
};

const EMPTY_DATA: DashboardData = {
  customers: 0,
  admins: 0,
  meals: 0,
  orders: 0,
  revenue: 0,
  pending: 0,
  processing: 0,
  completed: 0,
  cancelled: 0,
  paid: 0,
};

const REVENUE_STATUSES = [
  "paid",
  "processing",
  "completed",
];

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 0,
  }).format(amount);

export default function SuperAdminDashboard() {
  const [data, setData] =
    useState<DashboardData>(EMPTY_DATA);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      setErrorMessage("");

      const [
        customersResult,
        adminsResult,
        mealsResult,
        ordersCountResult,
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", "user"),

        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", "admin"),

        supabase
          .from("meals")
          .select("id", { count: "exact", head: true }),

        supabase
          .from("orders")
          .select("id", { count: "exact", head: true }),
      ]);

      if (customersResult.error) throw customersResult.error;
      if (adminsResult.error) throw adminsResult.error;
      if (mealsResult.error) throw mealsResult.error;
      if (ordersCountResult.error) throw ordersCountResult.error;

      // Kunin ang lahat ng order records nang naka-page.
      const allOrders: OrderRecord[] = [];
      const pageSize = 1000;
      let from = 0;

      while (true) {
        const { data: pageData, error } = await supabase
          .from("orders")
          .select("total, status")
          .range(from, from + pageSize - 1);

        if (error) throw error;

        const page = (pageData ?? []) as OrderRecord[];

        allOrders.push(...page);

        if (page.length < pageSize) {
          break;
        }

        from += pageSize;
      }

      let revenue = 0;
      let pending = 0;
      let processing = 0;
      let completed = 0;
      let cancelled = 0;
      let paid = 0;

      allOrders.forEach((order) => {
        const status = (order.status ?? "").toLowerCase();

        if (status === "pending") pending++;
        if (status === "processing") processing++;
        if (status === "completed") completed++;
        if (status === "cancelled") cancelled++;
        if (status === "paid") paid++;

        if (REVENUE_STATUSES.includes(status)) {
          revenue += Number(order.total) || 0;
        }
      });

      setData({
        customers: customersResult.count ?? 0,
        admins: adminsResult.count ?? 0,
        meals: mealsResult.count ?? 0,
        orders: ordersCountResult.count ?? 0,
        revenue,
        pending,
        processing,
        completed,
        cancelled,
        paid,
      });
    } catch (error) {
      console.error("Super Admin Dashboard Error:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load dashboard."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadDashboard());

    const channel = supabase
      .channel("geraldzone-super-admin-dashboard")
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
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadDashboard]);

  const handleRefresh = () => {
    setRefreshing(true);
    void loadDashboard();
  };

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

          <Text style={styles.title}>
            Super Admin
          </Text>

          <Text style={styles.subtitle}>
            System-wide management overview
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

      

      {/* ERROR */}
      {!!errorMessage && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>
            {errorMessage}
          </Text>

          <TouchableOpacity onPress={handleRefresh}>
            <Text style={styles.retryText}>
              Try Again
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* LOADING */}
      {loading && (
        <View style={styles.loading}>
          <ActivityIndicator
            size="large"
            color="#FFD700"
          />

          <Text style={styles.loadingText}>
            Loading system data...
          </Text>
        </View>
      )}

      {/* SYSTEM STATISTICS */}
      <Text style={styles.sectionTitle}>
        System Statistics
      </Text>

      <View style={styles.grid}>
        <StatCard
          icon="people-outline"
          label="CUSTOMERS"
          value={data.customers}
          color="#64B5F6"
        />

        <StatCard
          icon="shield-checkmark-outline"
          label="ADMINS"
          value={data.admins}
          color="#BA8BFF"
        />

        <StatCard
          icon="restaurant-outline"
          label="TOTAL MEALS"
          value={data.meals}
          color="#FFD700"
        />

        <StatCard
          icon="receipt-outline"
          label="TOTAL ORDERS"
          value={data.orders}
          color="#4DD0E1"
        />
      </View>

      {/* REVENUE */}
      <Text style={styles.sectionTitle}>
        Revenue Overview
      </Text>

      <View style={styles.revenueCard}>
        <View style={styles.revenueHeader}>
          <Ionicons
            name="wallet-outline"
            size={24}
            color="#FFD700"
          />

          <Text style={styles.revenueLabel}>
            TOTAL RECORDED REVENUE
          </Text>
        </View>

        <Text style={styles.revenueValue}>
          {formatCurrency(data.revenue)}
        </Text>

        <Text style={styles.revenueNote}>
          Paid, processing and completed orders
        </Text>
      </View>

      {/* ORDER MANAGEMENT OVERVIEW */}
      <Text style={styles.sectionTitle}>
        Order Status Overview
      </Text>

      <View style={styles.grid}>
        <StatusCard
          label="Pending"
          value={data.pending}
          color="#E6B84A"
          icon="time-outline"
        />

        <StatusCard
          label="Paid"
          value={data.paid}
          color="#4DD0E1"
          icon="card-outline"
        />

        <StatusCard
          label="Processing"
          value={data.processing}
          color="#64B5F6"
          icon="sync-outline"
        />

        <StatusCard
          label="Completed"
          value={data.completed}
          color="#66BB6A"
          icon="checkmark-circle-outline"
        />

        <StatusCard
          label="Cancelled"
          value={data.cancelled}
          color="#EF5350"
          icon="close-circle-outline"
        />
      </View>

      {/* MANAGEMENT MODULES */}
      <Text style={styles.sectionTitle}>
        Management Modules
      </Text>

      <View style={styles.moduleCard}>
        <ModuleRow
          icon="shield-outline"
          title="Admin Management"
          description="Manage administrator accounts"
          onPress={() => router.push("/super-admin/admins")}
        />

        <View style={styles.separator} />

        <ModuleRow
          icon="people-outline"
          title="Customer Management"
          description="View and manage customer records"
          onPress={() => router.push("/super-admin/customers")}
        />

        <View style={styles.separator} />

        <ModuleRow
          icon="receipt-outline"
          title="Order Management"
          description="Monitor and manage all orders"
          onPress={() => router.push("/super-admin/orders")}
        />

        <View style={styles.separator} />

        
        <ModuleRow
          icon="restaurant-outline"
          title="Meal Management"
          description="Manage meals and availability"
          onPress={() => router.push("/super-admin/meals")}
        />

        <View style={styles.separator} />

        <ModuleRow
          icon="cube-outline"
          title="Inventory Management"
          description="Monitor system-wide stock and transactions"
          onPress={() => router.push("/super-admin/inventory")}
        />

        <View style={styles.separator} />

        <ModuleRow
          icon="calendar-outline"
          title="Staff Schedule Management"
          description="View and manage staff schedules across all branches"
          onPress={() => router.push("/super-admin/schedules")}
        />

      </View>

      <View style={styles.notice}>
        <Ionicons
          name="information-circle-outline"
          size={20}
          color="#FFD700"
        />

        <Text style={styles.noticeText}>
          This dashboard displays system-wide statistics.
          Pull down to refresh or wait for database changes
          to update the displayed information.
        </Text>
      </View>
    </ScrollView>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  value: number;
  color: string;
}) {
  return (
    <View style={styles.statCard}>
      <View style={styles.statHeader}>
        <Text style={styles.statLabel}>{label}</Text>

        <Ionicons
          name={icon}
          size={20}
          color={color}
        />
      </View>

      <Text style={[styles.statValue, { color }]}>
        {value.toLocaleString()}
      </Text>
    </View>
  );
}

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
      <Ionicons
        name={icon}
        size={20}
        color={color}
      />

      <Text style={[styles.statusValue, { color }]}>
        {value}
      </Text>

      <Text style={styles.statusLabel}>
        {label}
      </Text>
    </View>
  );
}

function ModuleRow({
  icon,
  title,
  description,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  description: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={styles.moduleRow}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.moduleIcon}>
        <Ionicons
          name={icon}
          size={21}
          color="#FFD700"
        />
      </View>

      <View style={styles.moduleInfo}>
        <Text style={styles.moduleTitle}>
          {title}
        </Text>

        <Text style={styles.moduleDescription}>
          {description}
        </Text>
      </View>

      <Ionicons
        name="chevron-forward"
        size={18}
        color="#FFD700"
      />
    </TouchableOpacity>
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
    marginTop: 15,
    marginBottom: 25,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  brand: {
    color: "#FFD700",
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 3,
  },

  title: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "bold",
    marginTop: 10,
  },

  subtitle: {
    color: "#999999",
    fontSize: 12,
    marginTop: 6,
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

  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
    marginTop: 25,
    marginBottom: 14,
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },

  statCard: {
    width: "47%",
    flexGrow: 1,
    flexBasis: "45%",
    minHeight: 115,
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 15,
    padding: 15,
  },

  statHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  statLabel: {
    color: "#999999",
    fontSize: 9,
    fontWeight: "bold",
  },

  statValue: {
    fontSize: 27,
    fontWeight: "bold",
    marginTop: 18,
  },

  revenueCard: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#806D1A",
    borderRadius: 15,
    padding: 18,
  },

  revenueHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  revenueLabel: {
    color: "#AAAAAA",
    fontSize: 10,
    fontWeight: "bold",
  },

  revenueValue: {
    color: "#FFD700",
    fontSize: 29,
    fontWeight: "bold",
    marginTop: 18,
  },

  revenueNote: {
    color: "#888888",
    fontSize: 10,
    marginTop: 7,
  },

  statusCard: {
    width: "30%",
    flexGrow: 1,
    flexBasis: "28%",
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 13,
    padding: 13,
    minHeight: 100,
  },

  statusValue: {
    fontSize: 21,
    fontWeight: "bold",
    marginTop: 9,
  },

  statusLabel: {
    color: "#AAAAAA",
    fontSize: 10,
    marginTop: 3,
  },

  moduleCard: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 15,
    paddingHorizontal: 15,
  },

  moduleRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 17,
  },

  moduleIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#1A1912",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#554A18",
  },

  moduleInfo: {
    flex: 1,
    marginLeft: 13,
  },

  moduleTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
  },

  moduleDescription: {
    color: "#888888",
    fontSize: 10,
    marginTop: 5,
  },

  separator: {
    height: 1,
    backgroundColor: "#263329",
  },

  notice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "#101914",
    borderRadius: 12,
    padding: 15,
    marginTop: 25,
  },

  noticeText: {
    color: "#AAAAAA",
    fontSize: 11,
    lineHeight: 18,
    flex: 1,
  },

  loading: {
    alignItems: "center",
    padding: 20,
  },

  loadingText: {
    color: "#AAAAAA",
    fontSize: 11,
    marginTop: 10,
  },

  errorBox: {
    backgroundColor: "#241313",
    borderWidth: 1,
    borderColor: "#743333",
    borderRadius: 12,
    padding: 14,
    marginBottom: 15,
  },

  errorText: {
    color: "#FF9999",
    fontSize: 12,
  },


  retryText: {
    color: "#FFD700",
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 10,
  },
});

