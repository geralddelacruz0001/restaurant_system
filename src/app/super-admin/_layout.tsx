import { Redirect, Stack } from "expo-router";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useAuth } from "../../contexts/AuthContext";
import LogoutButton from "../../components/LogoutButton";

export default function SuperAdminLayout() {
  const { session, role, loading, signOut } = useAuth();

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#FFD700" />
        <Text style={styles.loadingText}>
          Verifying Super Admin access...
        </Text>
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  if (role === "user") {
    return <Redirect href="/user" />;
  }

  if (role === "admin") {
    return <Redirect href="/admin" />;
  }

  if (role === "co_worker") {
    return <Redirect href="/co-worker" />;
  }

  if (role === "worker") {
    return <Redirect href="/worker" />;
  }

  if (role !== "super_admin") {
    return (
      <View style={styles.center}>
        <Text style={styles.deniedTitle}>ACCESS DENIED</Text>

        <Text style={styles.deniedText}>
          Your account does not have Super Admin permission.
        </Text>

        <TouchableOpacity
          style={styles.button}
          onPress={() => {
            void signOut().catch((error) => {
              console.error("Sign out error:", error);
            });
          }}
        >
          <Text style={styles.buttonText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerTitle: "GeraldZone Super Admin",
        headerStyle: {
          backgroundColor: "#080D0B",
        },
        headerTintColor: "#FFD700",
        headerTitleStyle: {
          fontWeight: "bold",
          fontSize: 15,
        },
        headerRight: () => <LogoutButton />,
        contentStyle: {
          backgroundColor: "#080D0B",
        },
      }}
    />
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: "#080D0B",
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
  },
  loadingText: {
    color: "#AAAAAA",
    marginTop: 15,
    fontSize: 12,
  },
  deniedTitle: {
    color: "#FF5555",
    fontSize: 25,
    fontWeight: "bold",
  },
  deniedText: {
    color: "#AAAAAA",
    fontSize: 13,
    textAlign: "center",
    marginTop: 12,
    lineHeight: 20,
  },
  button: {
    backgroundColor: "#1A1912",
    width: 120,
    height: 40,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "#FFD700",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 25,
  },
  buttonText: {
    color: "#FFD700",
    fontSize: 12,
    fontWeight: "bold",
  },
});
