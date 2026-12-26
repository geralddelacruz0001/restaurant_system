
import * as Linking from "expo-linking";
import { Link } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../../lib/supabase";

function message(text: string) {
  if (Platform.OS === "web") {
    window.alert(text);
  } else {
    Alert.alert("GeraldZone", text);
  }
}

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    if (!email.trim()) {
      message("Enter your email address.");
      return;
    }

    setLoading(true);

    try {
      const redirectTo =
        Platform.OS === "web"
          ? `${window.location.origin}/reset-password`
          : Linking.createURL("reset-password");

      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo }
      );

      if (error) {
        message(error.message);
        return;
      }

      message(
        "If the account exists, a password reset email will be sent. Please check your inbox."
      );
    } catch (error) {
      console.error("Password reset request error:", error);
      message("Unable to send reset email. Please try again.");
    } finally {
      setLoading(false);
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
        autoCorrect={false}
        value={email}
        onChangeText={setEmail}
      />

      <TouchableOpacity
        style={styles.button}
        onPress={handleReset}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFD700" />
        ) : (
          <Text style={styles.buttonText}>SEND RESET EMAIL</Text>
        )}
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
