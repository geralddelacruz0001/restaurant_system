
import {
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import type { Meal } from "../storage/meals";

// =====================================
// PROPS
// =====================================

interface GeeCardProps {
  meal: Meal;
  onPress?: (meal: Meal) => void;
  onDelete?: (meal: Meal) => void;
}

// =====================================
// GEE CARD COMPONENT
// =====================================

export default function GeeCard({
  meal,
  onPress,
  onDelete,
}: GeeCardProps) {

  return (
    <View style={styles.card}>

      {/* MEAL IMAGE */}

      <Image
        source={{ uri: meal.image }}
        style={styles.image}
        resizeMode="cover"
      />

      {/* MEAL DETAILS */}

      <View style={styles.details}>

        <Text style={styles.name} numberOfLines={1}>
          {meal.name}
        </Text>

        <Text style={styles.category}>
          {meal.category}
        </Text>

        <View style={styles.infoRow}>
          <Text style={styles.price}>
            {meal.price}
          </Text>

          {meal.rating ? (
            <Text style={styles.rating}>
              ★ {meal.rating}
            </Text>
          ) : null}
        </View>

        {/* ADD TO CART */}

        <TouchableOpacity
          style={styles.addButton}
          activeOpacity={0.8}
          onPress={() => onPress?.(meal)}
        >
          <Text style={styles.addButtonText}>
            Add to Cart
          </Text>
        </TouchableOpacity>

        {/* DELETE MEAL */}

        <TouchableOpacity
          style={styles.deleteButton}
          activeOpacity={0.8}
          onPress={() => onDelete?.(meal)}
        >
          <Text style={styles.deleteButtonText}>
            Delete Meal
          </Text>
        </TouchableOpacity>

      </View>
    </View>
  );
}

// =====================================
// STYLES
// =====================================

const styles = StyleSheet.create({

  card: {
    width: "48%",
    backgroundColor: "#101914",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.25)",
    overflow: "hidden",
    marginBottom: 16,
  },

  image: {
    width: "100%",
    height: 125,
    backgroundColor: "#26372C",
  },

  details: {
    padding: 11,
  },

  name: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },

  category: {
    color: "#A0A0A0",
    fontSize: 11,
    marginTop: 5,
  },

  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
  },

  price: {
    color: "#ffd700",
    fontSize: 14,
    fontWeight: "bold",
  },

  rating: {
    color: "#ffd700",
    fontSize: 11,
  },

  addButton: {
    backgroundColor: "#ffd700",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 12,
  },

  addButtonText: {
    color: "#080D0B",
    fontSize: 12,
    fontWeight: "bold",
  },

  deleteButton: {
    backgroundColor: "#2A1717",
    borderWidth: 1,
    borderColor: "#8B3030",
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 8,
  },

  deleteButtonText: {
    color: "#FF7777",
    fontSize: 12,
    fontWeight: "bold",
  },

});
