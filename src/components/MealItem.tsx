
import {
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

interface MealItemProps {
  name: string;
  category: string;
  price: string;
  rating: string;
  image: string;
  onPress?: () => void;
  onDelete?: () => void;
}

export default function MealItem({
  name,
  category,
  price,
  rating,
  image,
  onPress,
  onDelete,
}: MealItemProps) {
  return (
    <View style={styles.card}>
      <Image
        source={{ uri: image }}
        style={styles.image}
        resizeMode="cover"
      />

      <View style={styles.details}>
        <Text style={styles.name}>{name}</Text>

        <Text style={styles.category}>
          {category}
        </Text>

        <View style={styles.infoRow}>
          <Text style={styles.price}>{price}</Text>

          <Text style={styles.rating}>
            ★ {rating}
          </Text>
        </View>

        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={styles.addButton}
            onPress={onPress}
            activeOpacity={0.8}
          >
            <Text style={styles.addButtonText}>
              + Add to Cart
            </Text>
          </TouchableOpacity>

          {onDelete && (
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={onDelete}
              activeOpacity={0.8}
            >
              <Text style={styles.deleteText}>
                Delete
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    backgroundColor: "#101914",
    borderRadius: 16,
    padding: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#665719",
  },

  image: {
    width: 105,
    height: 125,
    borderRadius: 12,
    backgroundColor: "#17221B",
  },

  details: {
    flex: 1,
    marginLeft: 13,
    justifyContent: "center",
  },

  name: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },

  category: {
    color: "#8A9B90",
    fontSize: 12,
    marginTop: 5,
  },

  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
    marginBottom: 12,
  },

  price: {
    color: "#ffd700",
    fontSize: 15,
    fontWeight: "bold",
  },

  rating: {
    color: "#ffd700",
    fontSize: 12,
  },

  buttonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  addButton: {
    backgroundColor: "#ffd700",
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 8,
    flex: 1,
    alignItems: "center",
  },

  addButtonText: {
    color: "#080D0B",
    fontSize: 11,
    fontWeight: "bold",
  },

  deleteButton: {
    backgroundColor: "#351919",
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 8,
  },

  deleteText: {
    color: "#FF7777",
    fontSize: 11,
    fontWeight: "bold",
  },
});
