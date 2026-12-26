
import { useState } from "react";
import {
  Alert,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Link } from "expo-router";
import { supabase } from "../../lib/supabase";

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    if (!email.trim()) {
      if (Platform.OS === "web") {
        window.alert("Enter your email address.");
      } else {
        Alert.alert("GeraldZone", "Enter your email address.");
      }
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim()
    );

    setLoading(false);

    const result = error
      ? error.message
      : "If the account exists, a password reset email will be sent.";

    if (Platform.OS === "web") {
      window.alert(result);
    } else {
      Alert.alert("GeraldZone", result);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Forgot Password?</Text>
      <Text style={styles.subtitle}>
        Enter your email to request a password reset.
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Email address"
        placeholderTextColor="#888"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />

      <TouchableOpacity
        style={styles.button}
        onPress={handleReset}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? "SENDING..." : "SEND RESET EMAIL"}
        </Text>
      </TouchableOpacity>

      <Link href="/login" style={styles.link}>
        Back to Login
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#080D0B",
    justifyContent: "center",
    padding: 25,
  },
  title: {
    color: "#FFD700",
    fontSize: 25,
    fontWeight: "bold",
    textAlign: "center",
  },
  subtitle: {
    color: "#AAAAAA",
    textAlign: "center",
    marginVertical: 20,
  },
  input: {
    backgroundColor: "#101914",
    color: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#26352C",
    borderRadius: 12,
    padding: 15,
  },
  button: {
    backgroundColor: "#1a1912",
    borderWidth: 1,
    borderColor: "#FFD700",
    borderRadius: 30,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
  },
  buttonText: {
    color: "#FFD700",
    fontWeight: "bold",
  },
  link: {
    color: "#FFD700",
    textAlign: "center",
    marginTop: 25,
  },
});
