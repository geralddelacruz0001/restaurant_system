

import {
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";

interface HomeHeaderProps {
  title?: string;
  subtitle?: string;
  username?: string;
}

export default function HomeHeader({
  title = "Coffee Shop",
  subtitle = "Welcome back!",
  username = "IfDcctaf Gd",
}: HomeHeaderProps) {

  return (
    <View style={styles.container}>

      <StatusBar
        barStyle="light-content"
        // backgroundColor="#080D0B"
      />

      <View style={styles.topSection}>

        <View>
          <Text style={styles.greeting}>
            HELLO, {username.toUpperCase()}
          </Text>

          <Text style={styles.title}>
            {title}
          </Text>

          <Text style={styles.subtitle}>
            {subtitle}
          </Text>
        </View>

        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {username.charAt(0).toUpperCase()}
          </Text>
        </View>

      </View>

      <View style={styles.divider} />

    </View>
  );
}

const styles = StyleSheet.create({

  container: {
    paddingTop: 20,
    paddingBottom: 15,
  },

  topSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  greeting: {
    color: "#ffd700",
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 2,
    marginBottom: 8,
  },

  title: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "bold",
  },

  subtitle: {
    color: "#8A9B90",
    fontSize: 13,
    marginTop: 6,
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#17271D",
    borderWidth: 1,
    borderColor: "#ffd700",
    justifyContent: "center",
    alignItems: "center",
  },

  avatarText: {
    color: "#ffd700",
    fontSize: 20,
    fontWeight: "bold",
  },

  divider: {
    height: 1,
    backgroundColor: "rgba(156,255,181,0.2)",
    marginTop: 20,
  },

});
