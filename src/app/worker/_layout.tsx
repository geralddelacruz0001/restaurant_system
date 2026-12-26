import { Redirect, Stack } from "expo-router";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useAuth } from "../../contexts/AuthContext";

export default function WorkerLayout() {
  const { session, role, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#FFD700" />
        <Text style={styles.message}>
          Verifying Worker access...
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

  if (role === "super_admin") {
    return <Redirect href="/super-admin" />;
  }

  if (role === "co_worker") {
    return <Redirect href="/co-worker" />;
  }

  if (role !== "worker") {
    return (
      <View style={styles.center}>
        <Text style={styles.denied}>ACCESS DENIED</Text>
        <Text style={styles.message}>
          Worker permission is required.
        </Text>
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: "#080D0B",
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
  },
  message: {
    color: "#AAAAAA",
    fontSize: 13,
    textAlign: "center",
    marginTop: 12,
  },
  denied: {
    color: "#FF5555",
    fontSize: 25,
    fontWeight: "bold",
  },
});