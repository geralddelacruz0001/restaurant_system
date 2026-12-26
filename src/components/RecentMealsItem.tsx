
import {
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

interface RecentMealsItemProps {
  name: string;
  category: string;
  price: string;
  image: string;
  date?: string;
  onPress?: () => void;
}

export default function RecentMealsItem({
  name,
  category,
  price,
  image,
  date = "Recently added",
  onPress,
}: RecentMealsItemProps) {
  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {/* MEAL IMAGE */}
      <Image
        source={{ uri: image }}
        style={styles.image}
        resizeMode="cover"
      />

      {/* MEAL INFORMATION */}
      <View style={styles.details}>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>

        <Text style={styles.category}>
          {category}
        </Text>

        <Text style={styles.date}>
          {date}
        </Text>

        <Text style={styles.price}>
          {price}
        </Text>
      </View>

      {/* RECENT BADGE */}
      <View style={styles.badge}>
        <Text style={styles.badgeText}>
          NEW
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "rgba(156,255,181,0.25)",
    borderRadius: 14,
    padding: 10,
    marginBottom: 12,
  },

  image: {
    width: 85,
    height: 85,
    borderRadius: 10,
    backgroundColor: "#26352C",
  },

  details: {
    flex: 1,
    marginLeft: 12,
  },

  name: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },

  category: {
    color: "#A0A0A0",
    fontSize: 12,
    marginTop: 4,
  },

  date: {
    color: "#777777",
    fontSize: 11,
    marginTop: 4,
  },

  price: {
    color: "#ffd700",
    fontSize: 15,
    fontWeight: "bold",
    marginTop: 6,
  },

  badge: {
    backgroundColor: "rgba(156,255,181,0.15)",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
    alignSelf: "flex-start",
  },

  badgeText: {
    color: "#ffd700",
    fontSize: 10,
    fontWeight: "bold",
  },
});
