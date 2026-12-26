import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Text,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../contexts/AuthContext";

export default function LogoutButton() {
  const router = useRouter();
  const { signOut } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleLogout = () => {
    const confirmLogout = async () => {
      try {
        setLoading(true);
        await signOut();
        router.replace("/login");
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Unable to log out.";

        if (Platform.OS === "web") {
          window.alert(message);
        } else {
          Alert.alert("GeraldZone", message);
        }
      } finally {
        setLoading(false);
      }
    };

    if (Platform.OS === "web") {
      const confirmed = window.confirm(
        "Are you sure you want to log out?"
      );

      if (confirmed) {
        void confirmLogout();
      }

      return;
    }

    Alert.alert(
      "Logout",
      "Are you sure you want to log out?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Logout",
          style: "destructive",
          onPress: () => {
            void confirmLogout();
          },
        },
      ]
    );
  };

  return (
    <TouchableOpacity
      onPress={handleLogout}
      disabled={loading}
      style={{
        backgroundColor: "#1a1912",
        borderWidth: 1,
        borderColor: "#FFD700",
        borderRadius: 30,
        paddingHorizontal: 13,
        paddingVertical: 8,
        marginRight: 12,
        minWidth: 75,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {loading ? (
        <ActivityIndicator color="#FFD700" size="small" />
      ) : (
        <Text
          style={{
            color: "#FFD700",
            fontSize: 11,
            fontWeight: "bold",
          }}
        >
          LOGOUT
        </Text>
      )}
    </TouchableOpacity>
  );
}