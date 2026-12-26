import { Link } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import LogoutButton from "../../components/LogoutButton";

export default function CoWorkerDashboard() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>GERALDZONE</Text>
      <Text style={styles.heading}>Co-worker Dashboard</Text>

      <Text style={styles.description}>
        Welcome to your branch workspace.
      </Text>

      <Text style={styles.notice}>
        Staff features are being prepared.
      </Text>

      

      <Link href="/co-worker/schedule" asChild>
        <TouchableOpacity style={styles.scheduleButton}>
          <Ionicons name="calendar-outline" size={21} color="#FFD700" />
          <Text style={styles.scheduleButtonText}>My Schedule</Text>
          <Ionicons name="chevron-forward" size={19} color="#FFD700" />
        </TouchableOpacity>
      </Link>

      <LogoutButton />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#080D0B",
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
  },
  title: {
    color: "#FFD700",
    fontSize: 25,
    fontWeight: "bold",
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 15,
  },
  description: {
    color: "#AAAAAA",
    marginTop: 12,
    textAlign: "center",
  },
  notice: {
    color: "#FFD700",
    fontSize: 12,
    marginTop: 25,
    marginBottom: 20,
  },
  scheduleButton: {
    backgroundColor: "#1A1912",
    borderWidth: 1,
    borderColor: "#FFD700",
    borderRadius: 30,
    paddingVertical: 13,
    paddingHorizontal: 18,
    marginBottom: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },
  scheduleButtonText: {
    color: "#FFD700",
    fontSize: 13,
    fontWeight: "bold",
    flex: 1,
    marginLeft: 12,
  },});
