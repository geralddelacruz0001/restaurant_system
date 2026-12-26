
import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

export default function UserHome() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>GERALDZONE</Text>
      <Text style={styles.subtitle}>Customer Dashboard</Text>

      <Link href="/user/meals" style={styles.link}>
        Browse Meals
      </Link>

      <Link href="/cart" style={styles.link}>
        View Cart
      </Link>

      <Link href="/order-history" style={styles.link}>
        Order History
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#080D0B",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  title: {
    color: "#FFD700",
    fontSize: 28,
    fontWeight: "900",
  },
  subtitle: {
    color: "#AAAAAA",
    marginTop: 8,
    marginBottom: 30,
  },
  link: {
    color: "#FFD700",
    padding: 15,
  },
});
