
import { useAuth } from "../../../contexts/AuthContext";
import { useRouter } from "expo-router";
import {
  Alert,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function UserProfile() {
  const { session, signOut } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await signOut();
      router.replace("/login");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Logout failed.";

      if (Platform.OS === "web") {
        window.alert(message);
      } else {
        Alert.alert("GeraldZone", message);
      }
    }
  };

  return (
    <View style={{
      flex: 1,
      backgroundColor: "#080D0B",
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    }}>
      <Text style={{
        color: "#FFD700",
        fontSize: 24,
        fontWeight: "bold",
      }}>
        My Profile
      </Text>

      <Text style={{
        color: "#FFFFFF",
        marginTop: 15,
      }}>
        {session?.user.email}
      </Text>

      <TouchableOpacity
        onPress={handleLogout}
        style={{
          backgroundColor: "#1a1912",
          width: 110,
          height: 40,
          borderRadius: 30,
          borderWidth: 1,
          borderColor: "#FFD700",
          justifyContent: "center",
          alignItems: "center",
          marginTop: 30,
        }}
      >
        <Text style={{ color: "#FFD700", fontWeight: "bold" }}>
          LOGOUT
        </Text>
      </TouchableOpacity>
    </View>
  );
}
