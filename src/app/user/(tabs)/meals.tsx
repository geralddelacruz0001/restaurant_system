
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { supabase } from "../../../lib/supabase";
import { addToCart } from "../../../storage/cart";

interface Meal {
  id: number;
  name: string;
  category: string;
  price: number;
  rating: number | null;
  image_url: string | null;
  is_available: boolean;
}

export default function UserMeals() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [addingMealId, setAddingMealId] = useState<number | null>(null);

  const loadMeals = async () => {
    try {
      setErrorMessage("");

      const { data, error } = await supabase
        .from("meals")
        .select(
          "id, name, category, price, rating, image_url, is_available"
        )
        .eq("is_available", true)
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      setMeals((data ?? []) as Meal[]);
    } catch (error: any) {
      console.error("Meals error:", error);
      setErrorMessage(
        error?.message || "Unable to load meals. Please try again."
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

    const handleAddToCart = async (meal: Meal) => {
    try {
      setAddingMealId(meal.id);

      await addToCart({
        id: meal.id,
        name: meal.name,
        category: meal.category,
        price: meal.price,
        rating: meal.rating,
        image_url: meal.image_url,
      });

      Alert.alert(
        "Added to Cart",
        `${meal.name} has been added to your cart.`
      );
    } catch (error: any) {
      console.error("Add to cart error:", error);

      Alert.alert(
        "Cart Error",
        error?.message || "Unable to add this meal to your cart."
      );
    } finally {
      setAddingMealId(null);
    }
  };

  const renderMeal = ({ item }: { item: Meal }) => {
    return (
      <View style={styles.mealCard}>
        {item.image_url ? (
          <Image
            source={{ uri: item.image_url }}
            style={styles.mealImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.placeholderIcon}>🍽️</Text>
          </View>
        )}

        <View style={styles.mealInfo}>
          <Text style={styles.mealName}>{item.name}</Text>

          <Text style={styles.category}>
            {item.category}
          </Text>

          <Text style={styles.price}>
            ₱{Number(item.price).toFixed(2)}
          </Text>

          {item.rating !== null && (
            <Text style={styles.rating}>
              ★ {Number(item.rating).toFixed(1)}
            </Text>
          )}

          <Text style={styles.available}>
            AVAILABLE
          </Text>
          <Pressable
            style={[
              styles.addToCartButton,
              addingMealId === item.id && styles.disabledButton,
            ]}
            onPress={() => handleAddToCart(item)}
            disabled={addingMealId !== null}
          >
            <Text style={styles.addToCartButtonText}>
              {addingMealId === item.id ? "ADDING..." : "ADD +"}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#FFD700" />
        <Text style={styles.loadingText}>Loading meals...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.brand}>ZONE</Text>
        <Text style={styles.title}>Available Meals</Text>
        <Text style={styles.subtitle}>
          Discover delicious meals from our menu.
        </Text>
      </View>

      {errorMessage ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Unable to Load Meals</Text>
          <Text style={styles.emptyText}>{errorMessage}</Text>
        </View>
      ) : (
        <FlatList
          data={meals}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderMeal}
          contentContainerStyle={styles.listContent}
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
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Text style={styles.placeholderIcon}>🍽️</Text>
              <Text style={styles.emptyTitle}>
                No Meals Available
              </Text>
              <Text style={styles.emptyText}>
                Please check again later.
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
    paddingHorizontal: 20,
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
  header: {
    marginTop: 35,
    marginBottom: 22,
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
  listContent: {
    paddingBottom: 30,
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
    width: 115,
    height: 135,
    borderRadius: 11,
    backgroundColor: "#17221B",
  },
  imagePlaceholder: {
    width: 115,
    height: 135,
    borderRadius: 11,
    backgroundColor: "#17221B",
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderIcon: {
    fontSize: 35,
  },
  mealInfo: {
    flex: 1,
    paddingLeft: 14,
    justifyContent: "center",
  },
  mealName: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  category: {
    color: "#AAAAAA",
    fontSize: 12,
    marginTop: 5,
  },
  price: {
    color: "#FFD700",
    fontSize: 17,
    fontWeight: "bold",
    marginTop: 10,
  },
  rating: {
    color: "#FFD700",
    fontSize: 11,
    marginTop: 5,
  },
  available: {
    color: "#9CFFB5",
    fontSize: 9,
    fontWeight: "bold",
    marginTop: 8,
  },

  addToCartButton: {
    backgroundColor: "#1a1912",
    width: 80,
    height: 35,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#FFD700",
    borderStyle: "solid",
  },

  addToCartButtonText: {
    color: "#ffd700",
    fontSize: 10,
    fontWeight: "bold",
  },

  disabledButton: {
    opacity: 0.5,
  },


  emptyCard: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#263329",
    borderRadius: 15,
    padding: 25,
    alignItems: "center",
    marginTop: 15,
  },
  emptyTitle: {
    color: "#FFD700",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 12,
  },
  emptyText: {
    color: "#AAAAAA",
    fontSize: 12,
    textAlign: "center",
    marginTop: 10,
    lineHeight: 18,
  },
});
