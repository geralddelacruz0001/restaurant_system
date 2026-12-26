import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import LogoutButton from "../../components/LogoutButton";

export default function WorkerDashboard() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>GERALDZONE</Text>
      <Text style={styles.heading}>Worker Dashboard</Text>

      <Text style={styles.description}>
        Welcome to your branch workspace.
      </Text>

      <Text style={styles.notice}>
        Attendance and staff features are being prepared.
      </Text>

      <Link href="/worker/schedule" style={styles.scheduleLink}>
        <Text style={styles.scheduleLinkText}>MY SCHEDULE</Text>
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
    textAlign: "center",
  },
  scheduleLink: {
    backgroundColor: "#101914",
    borderColor: "#FFD700",
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 13,
    paddingHorizontal: 28,
    marginBottom: 20,
  },
  scheduleLinkText: {
    color: "#FFD700",
    fontSize: 14,
    fontWeight: "bold",
    letterSpacing: 1,
  },
});