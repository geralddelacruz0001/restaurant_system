
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { supabase } from "../../../lib/supabase";

export default function AddMealScreen() {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [saving, setSaving] = useState(false);

  const showMessage = (title: string, message: string) => {
    if (Platform.OS === "web") {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const handleAddMeal = async () => {
    const mealName = name.trim();
    const mealCategory = category.trim();
    const mealPrice = Number(price);

    if (!mealName || !mealCategory || !price.trim()) {
      showMessage("Missing Information", "Please complete the required fields.");
      return;
    }

    if (!Number.isFinite(mealPrice) || mealPrice <= 0) {
      showMessage("Invalid Price", "Please enter a valid price greater than zero.");
      return;
    }

    setSaving(true);

    try {
      const { error } = await supabase
        .from("meals")
        .insert({
          name: mealName,
          category: mealCategory,
          price: mealPrice,
          image_url: imageUrl.trim() || null,
          is_available: true,
        });

      if (error) {
        throw error;
      }

      setName("");
      setCategory("");
      setPrice("");
      setImageUrl("");

      showMessage("Success!", "Your meal has been saved to Supabase.");
    } catch (error: any) {
      console.error("Add meal error:", error);
      showMessage(
        "Unable to Save Meal",
        error?.message || "Something went wrong while saving the meal."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Text style={styles.brand}>ZONE</Text>
        <Text style={styles.title}>Add New Meal</Text>
        <Text style={styles.subtitle}>
          Add a new item to your restaurant menu.
        </Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>Meal Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter meal name"
          placeholderTextColor="#777777"
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>Category *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Filipino, Japanese, Italian"
          placeholderTextColor="#777777"
          value={category}
          onChangeText={setCategory}
        />

        <Text style={styles.label}>Price (₱) *</Text>
        <TextInput
            style={styles.input}
            placeholder="Enter price"
            placeholderTextColor="#777777"
            keyboardType="decimal-pad"
            value={price}
            onChangeText={setPrice}
        />

        <Text style={styles.label}>Image URL (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="Paste your image URL"
          placeholderTextColor="#777777"
          autoCapitalize="none"
          keyboardType="url"
          value={imageUrl}
          onChangeText={setImageUrl}
        />

        <TouchableOpacity
          style={[styles.addButton, saving && styles.disabledButton]}
          onPress={handleAddMeal}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFD700" />
          ) : (
            <Text style={styles.addButtonText}>SAVE MEAL</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.note}>
          New meals will automatically be marked as available.
        </Text>
      </View>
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
  form: {
    backgroundColor: "#101914",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#263329",
    padding: 18,
  },
  label: {
    color: "#FFD700",
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: "#080D0B",
    borderWidth: 1,
    borderColor: "#354238",
    borderRadius: 10,
    padding: 13,
    color: "#FFFFFF",
    fontSize: 13,
  },
  addButton: {
    backgroundColor: "#1a1912",
    height: 45,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "#FFD700",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 25,
  },
  disabledButton: {
    opacity: 0.6,
  },
  addButtonText: {
    color: "#FFD700",
    fontSize: 12,
    fontWeight: "bold",
  },
  note: {
    color: "#888888",
    fontSize: 11,
    textAlign: "center",
    marginTop: 15,
  },
});
