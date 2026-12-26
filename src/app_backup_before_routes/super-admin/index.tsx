
import { Text, View } from "react-native";

export default function SuperAdminDashboard() {
  return (
    <View style={{
      flex: 1,
      backgroundColor: "#080D0B",
      justifyContent: "center",
      alignItems: "center",
    }}>
      <Text style={{
        color: "#FFD700",
        fontSize: 25,
        fontWeight: "bold",
      }}>
        SUPER ADMIN
      </Text>

      <Text style={{
        color: "#AAAAAA",
        marginTop: 10,
      }}>
        GeraldZone Management Dashboard
      </Text>
    </View>
  );
}
