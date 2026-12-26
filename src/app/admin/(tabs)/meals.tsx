
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { supabase } from "../../../lib/supabase";

interface Meal {
  id: number;
  name: string;
  category: string;
  price: number;
  rating: number | null;
  image_url: string | null;
  is_available: boolean;
  created_at: string;
}

export default function AdminMealsScreen() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadMeals = async () => {
    try {
      const { data, error } = await supabase
        .from("meals")
        .select(
          "id, name, category, price, rating, image_url, is_available, created_at"
        )
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      setMeals((data || []) as Meal[]);
    } catch (error: any) {
      console.error("Load meals error:", error);
      Alert.alert(
        "Unable to Load Meals",
        error?.message || "Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadMeals();
    }, [])
  );

  const confirmDelete = (id: number) => {
    const performDelete = async () => {
      setDeletingId(id);

      try {
        const { error } = await supabase
          .from("meals")
          .delete()
          .eq("id", id);

        if (error) {
          throw error;
        }

        setMeals((current) => current.filter((meal) => meal.id !== id));
      } catch (error: any) {
        console.error("Delete meal error:", error);
        Alert.alert(
          "Delete Failed",
          error?.message || "Unable to delete this meal."
        );
      } finally {
        setDeletingId(null);
      }
    };

    if (Platform.OS === "web") {
      const confirmed = window.confirm(
        "Are you sure you want to delete this meal?"
      );

      if (confirmed) {
        performDelete();
      }
    } else {
      Alert.alert(
        "Delete Meal",
        "Are you sure you want to delete this meal?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: performDelete,
          },
        ]
      );
    }
  };

  const renderMeal = (meal: Meal) => (
    <View key={meal.id} style={styles.mealCard}>
      {meal.image_url ? (
        <Image
          source={{ uri: meal.image_url }}
          style={styles.mealImage}
          resizeMode="cover"
        />
      ) : (
        <View style={styles.imagePlaceholder}>
          <Text style={styles.placeholderIcon}>🍽️</Text>
        </View>
      )}

      <View style={styles.mealInfo}>
        <Text style={styles.mealName}>{meal.name}</Text>
        <Text style={styles.mealCategory}>{meal.category}</Text>

        <Text style={styles.mealPrice}>
          ₱{Number(meal.price).toFixed(2)}
        </Text>

        <Text
          style={[
            styles.status,
            meal.is_available ? styles.available : styles.unavailable,
          ]}
        >
          {meal.is_available ? "AVAILABLE" : "UNAVAILABLE"}
        </Text>

        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => confirmDelete(meal.id)}
          disabled={deletingId === meal.id}
        >
          <Text style={styles.deleteButtonText}>
            {deletingId === meal.id ? "DELETING..." : "DELETE MEAL"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor="#FFD700"
          onRefresh={() => {
            setRefreshing(true);
            loadMeals();
          }}
        />
      }
    >
      <View style={styles.header}>
        <Text style={styles.brand}>ZONE</Text>
        <Text style={styles.title}>Manage Meals</Text>
        <Text style={styles.subtitle}>
          Meals stored in your Supabase database.
        </Text>
      </View>

      <View style={styles.countCard}>
        <Text style={styles.countLabel}>TOTAL MEALS</Text>
        <Text style={styles.countNumber}>{meals.length}</Text>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#FFD700"
          style={styles.loader}
        />
      ) : meals.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.placeholderIcon}>🍽️</Text>
          <Text style={styles.emptyTitle}>No Meals Found</Text>
          <Text style={styles.emptyText}>
            Add your first meal using the Add Meal tab.
          </Text>
        </View>
      ) : (
        meals.map(renderMeal)
      )}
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
  header: {
    marginTop: 35,
    marginBottom: 25,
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
  countCard: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 15,
    padding: 18,
    marginBottom: 18,
  },
  countLabel: {
    color: "#999999",
    fontSize: 11,
    fontWeight: "bold",
  },
  countNumber: {
    color: "#FFD700",
    fontSize: 30,
    fontWeight: "bold",
    marginTop: 6,
  },
  loader: {
    marginTop: 40,
  },
  mealCard: {
    flexDirection: "row",
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 15,
    padding: 12,
    marginBottom: 14,
  },
  mealImage: {
    width: 105,
    height: 125,
    borderRadius: 10,
    backgroundColor: "#17221B",
  },
  imagePlaceholder: {
    width: 105,
    height: 125,
    borderRadius: 10,
    backgroundColor: "#17221B",
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderIcon: {
    fontSize: 35,
  },
  mealInfo: {
    flex: 1,
    paddingLeft: 13,
    justifyContent: "center",
  },
  mealName: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  mealCategory: {
    color: "#999999",
    fontSize: 11,
    marginTop: 4,
  },
  mealPrice: {
    color: "#FFD700",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 8,
  },
  status: {
    fontSize: 9,
    fontWeight: "bold",
    marginTop: 7,
  },
  available: {
    color: "#9CFFB5",
  },
  unavailable: {
    color: "#FF7777",
  },
  deleteButton: {
    backgroundColor: "#241313",
    borderWidth: 1,
    borderColor: "#8B3333",
    borderRadius: 20,
    paddingVertical: 7,
    paddingHorizontal: 10,
    alignSelf: "flex-start",
    marginTop: 9,
  },
  deleteButtonText: {
    color: "#FF8888",
    fontSize: 9,
    fontWeight: "bold",
  },
  emptyCard: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 16,
    padding: 25,
    alignItems: "center",
    marginTop: 10,
  },
  emptyTitle: {
    color: "#FFD700",
    fontSize: 17,
    fontWeight: "bold",
    marginTop: 12,
  },
  emptyText: {
    color: "#999999",
    fontSize: 12,
    textAlign: "center",
    lineHeight: 19,
    marginTop: 10,
  },
});
