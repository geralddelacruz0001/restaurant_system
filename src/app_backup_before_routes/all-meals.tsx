
import { useCallback, useMemo, useState } from "react";

import {
    ActivityIndicator,
    Alert,
    FlatList,
    Image,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

import { useFocusEffect } from "expo-router";

import {
    deleteMeal,
    getMeals,
    type Meal,
} from "../storage/meals";

// =====================================
// ALL MEALS DATA SCREEN
// =====================================

export default function AllMealsScreen() {

  const [meals, setMeals] = useState<Meal[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // =====================================
  // LOAD ALL MEALS
  // =====================================

  const loadMeals = useCallback(async () => {

    try {

      setLoading(true);

      const savedMeals = await getMeals();

      setMeals(savedMeals);

    } catch (error) {

      console.error("Load meals error:", error);

      if (Platform.OS === "web") {
        window.alert("Unable to load meals.");
      } else {
        Alert.alert(
          "Error",
          "Unable to load meals."
        );
      }

    } finally {

      setLoading(false);

    }

  }, []);

  // Reload whenever screen becomes active

  useFocusEffect(
    useCallback(() => {
      loadMeals();
    }, [loadMeals])
  );

  // =====================================
  // SEARCH MEALS
  // =====================================

  const filteredMeals = useMemo(() => {

    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return meals;
    }

    return meals.filter((meal) => {

      return (
        meal.name.toLowerCase().includes(keyword) ||
        meal.category.toLowerCase().includes(keyword) ||
        meal.price.toLowerCase().includes(keyword)
      );

    });

  }, [meals, search]);

  // =====================================
  // DELETE MEAL
  // =====================================

  const handleDelete = (meal: Meal) => {

    const performDelete = async () => {

      try {

        await deleteMeal(meal.id);

        setMeals((previousMeals) =>
          previousMeals.filter(
            (item) =>
              String(item.id) !== String(meal.id)
          )
        );

        if (Platform.OS === "web") {
          window.alert("Meal deleted successfully!");
        } else {
          Alert.alert(
            "Success",
            "Meal deleted successfully!"
          );
        }

      } catch (error) {

        console.error("Delete meal error:", error);

        const message =
          error instanceof Error
            ? error.message
            : String(error);

        if (Platform.OS === "web") {
          window.alert(
            `Failed to delete meal.\n${message}`
          );
        } else {
          Alert.alert(
            "Delete Failed",
            message
          );
        }

      }

    };

    if (Platform.OS === "web") {

      const confirmed = window.confirm(
        `Are you sure you want to delete "${meal.name}"?`
      );

      if (confirmed) {
        void performDelete();
      }

    } else {

      Alert.alert(
        "Delete Meal",
        `Are you sure you want to delete "${meal.name}"?`,
        [
          {
            text: "Cancel",
            style: "cancel",
          },
          {
            text: "Delete",
            style: "destructive",
            onPress: () => {
              void performDelete();
            },
          },
        ]
      );

    }

  };

  // =====================================
  // MEAL CARD
  // =====================================

  const renderMeal = ({ item }: { item: Meal }) => {

    return (

      <View style={styles.card}>

        <Image
          source={{ uri: item.image }}
          style={styles.image}
          resizeMode="cover"
        />

        <View style={styles.details}>

          <Text style={styles.mealName}>
            {item.name}
          </Text>

          <Text style={styles.category}>
            Category: {item.category}
          </Text>

          <Text style={styles.price}>
            Price: {item.price}
          </Text>

          <Text style={styles.rating}>
            Rating: {item.rating || "No rating"}
          </Text>

          <View style={styles.divider} />

          <Text style={styles.dataLabel}>
            MEAL INFORMATION
          </Text>

          <Text style={styles.dataText}>
            ID: {item.id}
          </Text>

          <Text style={styles.dataText}>
            Created:{" "}
            {item.createdAt
              ? new Date(item.createdAt).toLocaleString()
              : "Unknown"}
          </Text>

          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDelete(item)}
            activeOpacity={0.8}
          >

            <Text style={styles.deleteButtonText}>
              Delete Meal
            </Text>

          </TouchableOpacity>

        </View>

      </View>

    );

  };

  // =====================================
  // MAIN UI
  // =====================================

  return (

    <View style={styles.container}>

      <Text style={styles.header}>
        ALL MEALS DATA
      </Text>

      <Text style={styles.subtitle}>
        Manage all your saved meals
      </Text>

      {/* TOTAL MEALS */}

      <View style={styles.summaryCard}>

        <Text style={styles.summaryLabel}>
          TOTAL MEALS
        </Text>

        <Text style={styles.summaryNumber}>
          {meals.length}
        </Text>

      </View>

      {/* SEARCH */}

      <TextInput
        style={styles.searchInput}
        placeholder="Search meals..."
        placeholderTextColor="#888888"
        value={search}
        onChangeText={setSearch}
      />

      {/* RESULT COUNT */}

      <Text style={styles.resultText}>
        Showing {filteredMeals.length} of {meals.length} meals
      </Text>

      {/* MEALS LIST */}

      {loading ? (

        <ActivityIndicator
          size="large"
          color="#ffd700"
          style={styles.loader}
        />

      ) : (

        <FlatList
          data={filteredMeals}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderMeal}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={

            <View style={styles.emptyContainer}>

              <Text style={styles.emptyTitle}>
                No Meals Found
              </Text>

              <Text style={styles.emptyText}>
                Your saved meals will appear here.
              </Text>

            </View>

          }
          refreshing={loading}
          onRefresh={loadMeals}
        />

      )}

    </View>

  );

}

// =====================================
// STYLES
// =====================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: "#080D0B",
    padding: 16,
    paddingTop: 50,
  },

  header: {
    color: "#ffd700",
    fontSize: 25,
    fontWeight: "bold",
  },

  subtitle: {
    color: "#A0A0A0",
    fontSize: 14,
    marginTop: 5,
    marginBottom: 20,
  },

  summaryCard: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.35)",
    borderRadius: 15,
    padding: 18,
    marginBottom: 18,
  },

  summaryLabel: {
    color: "#A0A0A0",
    fontSize: 12,
    fontWeight: "bold",
  },

  summaryNumber: {
    color: "#ffd700",
    fontSize: 35,
    fontWeight: "bold",
    marginTop: 5,
  },

  searchInput: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.25)",
    borderRadius: 10,
    padding: 13,
    color: "#FFFFFF",
    marginBottom: 12,
  },

  resultText: {
    color: "#A0A0A0",
    fontSize: 12,
    marginBottom: 12,
  },

  listContent: {
    paddingBottom: 30,
  },

  card: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.25)",
    borderRadius: 15,
    overflow: "hidden",
    marginBottom: 18,
  },

  image: {
    width: "100%",
    height: 180,
    backgroundColor: "#26372C",
  },

  details: {
    padding: 15,
  },

  mealName: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
  },

  category: {
    color: "#A0A0A0",
    fontSize: 13,
    marginTop: 8,
  },

  price: {
    color: "#ffd700",
    fontSize: 17,
    fontWeight: "bold",
    marginTop: 8,
  },

  rating: {
    color: "#ffd700",
    fontSize: 13,
    marginTop: 5,
  },

  divider: {
    height: 1,
    backgroundColor: "rgba(255,215,0,0.2)",
    marginVertical: 15,
  },

  dataLabel: {
    color: "#ffd700",
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 8,
  },

  dataText: {
    color: "#CCCCCC",
    fontSize: 12,
    marginBottom: 6,
  },

  deleteButton: {
    backgroundColor: "#2A1717",
    borderWidth: 1,
    borderColor: "#8B3030",
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
    marginTop: 15,
  },

  deleteButtonText: {
    color: "#FF7777",
    fontWeight: "bold",
  },

  loader: {
    marginTop: 40,
  },

  emptyContainer: {
    alignItems: "center",
    padding: 30,
    marginTop: 30,
  },

  emptyTitle: {
    color: "#ffd700",
    fontSize: 20,
    fontWeight: "bold",
  },

  emptyText: {
    color: "#A0A0A0",
    marginTop: 8,
    textAlign: "center",
  },

});
