
import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Text, View } from "react-native";
import { supabase } from "../../../lib/supabase";

interface Meal {
  id: number;
  name: string;
  category: string;
  price: number;
}

export default function UserMeals() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadMeals() {
      const { data, error } = await supabase
        .from("meals")
        .select("id, name, category, price")
        .eq("is_available", true)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Meals error:", error.message);
      } else {
        setMeals((data ?? []) as Meal[]);
      }

      setLoading(false);
    }

    loadMeals();
  }, []);

  if (loading) {
    return <ActivityIndicator color="#FFD700" />;
  }

  return (
    <View style={{
      flex: 1,
      backgroundColor: "#080D0B",
      padding: 20,
    }}>
      <Text style={{
        color: "#FFD700",
        fontSize: 24,
        fontWeight: "bold",
        marginBottom: 20,
      }}>
        Available Meals
      </Text>

      <FlatList
        data={meals}
        keyExtractor={(item) => String(item.id)}
        ListEmptyComponent={
          <Text style={{ color: "#AAAAAA" }}>
            No meals available yet.
          </Text>
        }
        renderItem={({ item }) => (
          <View style={{
            backgroundColor: "#101914",
            padding: 16,
            borderRadius: 12,
            marginBottom: 12,
          }}>
            <Text style={{
              color: "#FFFFFF",
              fontSize: 16,
              fontWeight: "bold",
            }}>
              {item.name}
            </Text>

            <Text style={{ color: "#AAAAAA", marginTop: 5 }}>
              {item.category}
            </Text>

            <Text style={{
              color: "#FFD700",
              marginTop: 8,
              fontWeight: "bold",
            }}>
              ₱{Number(item.price).toFixed(2)}
            </Text>
          </View>
        )}
      />
    </View>
  );
}
