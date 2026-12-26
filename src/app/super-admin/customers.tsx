
import { useCallback, useEffect, useState } from "react";

import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import Ionicons from "@expo/vector-icons/Ionicons";
import { supabase } from "../../lib/supabase";

type Customer = {
  id: string;
  full_name: string | null;
  created_at: string;
};

export default function CustomerManagement() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const loadCustomers = useCallback(async () => {
    try {
      setErrorMessage("");

      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, created_at")
        .eq("role", "user")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setCustomers((data ?? []) as Customer[]);
    } catch (error) {
      console.error("Customer Management Error:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load customers."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadCustomers());

    const channel = supabase
      .channel("super-admin-customers")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "profiles",
        },
        () => {
          void loadCustomers();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadCustomers]);

  const filteredCustomers = customers.filter((customer) =>
    (customer.full_name ?? "")
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  const formatDate = (date: string) => {
    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return "Unknown date";
    }

    return parsed.toLocaleDateString("en-PH", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const renderCustomer = ({ item, index }: {
    item: Customer;
    index: number;
  }) => (
    <View style={styles.customerCard}>
      <View style={styles.avatar}>
        <Ionicons name="person" size={22} color="#FFD700" />
      </View>

      <View style={styles.customerInfo}>
        <Text style={styles.customerName}>
          {item.full_name?.trim() || "Unnamed Customer"}
        </Text>

        <Text style={styles.customerId} numberOfLines={1}>
          ID: {item.id}
        </Text>

        <Text style={styles.customerDate}>
          Registered: {formatDate(item.created_at)}
        </Text>
      </View>

      <View style={styles.numberBadge}>
        <Text style={styles.numberText}>
          #{index + 1}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.brand}>ZONE</Text>

        <Text style={styles.title}>Customer Management</Text>

        <Text style={styles.subtitle}>
          View and monitor registered customers
        </Text>
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryIcon}>
          <Ionicons
            name="people-outline"
            size={25}
            color="#FFD700"
          />
        </View>

        <View>
          <Text style={styles.summaryLabel}>
            TOTAL CUSTOMERS
          </Text>

          <Text style={styles.summaryValue}>
            {customers.length.toLocaleString()}
          </Text>
        </View>
      </View>

      <View style={styles.searchBox}>
        <Ionicons
          name="search-outline"
          size={20}
          color="#888888"
        />

        <TextInput
          style={styles.searchInput}
          placeholder="Search customer name..."
          placeholderTextColor="#777777"
          value={search}
          onChangeText={setSearch}
        />

        {search.length > 0 && (
          <Ionicons
            name="close-circle"
            size={19}
            color="#888888"
            onPress={() => setSearch("")}
          />
        )}
      </View>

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
            Loading customers...
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredCustomers}
          keyExtractor={(item) => item.id}
          renderItem={renderCustomer}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadCustomers();
              }}
              tintColor="#FFD700"
              colors={["#FFD700"]}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons
                name="people-outline"
                size={42}
                color="#555555"
              />

              <Text style={styles.emptyTitle}>
                No Customers Found
              </Text>

              <Text style={styles.emptyText}>
                {search
                  ? "Try another customer name."
                  : "Registered customers will appear here."}
              </Text>
            </View>
          }
        />
      )}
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
    paddingBottom: 20,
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
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 18,
  },

  summaryIcon: {
    width: 48,
    height: 48,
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
    height: 48,
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 12,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 15,
  },

  searchInput: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 12,
  },

  customerCard: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 14,
    padding: 14,
    marginBottom: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  avatar: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: "#1A1912",
    borderWidth: 1,
    borderColor: "#554A18",
    alignItems: "center",
    justifyContent: "center",
  },

  customerInfo: {
    flex: 1,
  },

  customerName: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
  },

  customerId: {
    color: "#777777",
    fontSize: 9,
    marginTop: 5,
  },

  customerDate: {
    color: "#AAAAAA",
    fontSize: 10,
    marginTop: 5,
  },

  numberBadge: {
    backgroundColor: "#1A1912",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },

  numberText: {
    color: "#FFD700",
    fontSize: 9,
    fontWeight: "bold",
  },

  listContent: {
    paddingBottom: 35,
    flexGrow: 1,
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingText: {
    color: "#AAAAAA",
    fontSize: 11,
    marginTop: 12,
  },

  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },

  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
    marginTop: 15,
  },

  emptyText: {
    color: "#888888",
    fontSize: 11,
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
});
