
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
import { Link, useRouter } from "expo-router";
import { supabase } from "../../lib/supabase";

function message(text: string) {
  if (Platform.OS === "web") {
    window.alert(text);
  } else {
    Alert.alert("GeraldZone", text);
  }
}

export default function RegisterScreen() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!fullName.trim() || !email.trim() || !password) {
      message("Please complete all fields.");
      return;
    }

    if (password.length < 8) {
      message("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
      },
    });

    setLoading(false);

    if (error) {
      message(error.message);
      return;
    }

    if (data.session) {
      router.replace("/");
    } else {
      message(
        "Registration successful. Please check your email to confirm your account, then log in."
      );
      router.replace("/login");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>GERALDZONE</Text>
      <Text style={styles.title}>Create Account</Text>
      <Text style={styles.subtitle}>
        Register as a customer
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Full name"
        placeholderTextColor="#888"
        value={fullName}
        onChangeText={setFullName}
      />

      <TextInput
        style={styles.input}
        placeholder="Email address"
        placeholderTextColor="#888"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        style={styles.input}
        placeholder="Password (minimum 8 characters)"
        placeholderTextColor="#888"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity
        style={styles.button}
        onPress={handleRegister}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFD700" />
        ) : (
          <Text style={styles.buttonText}>CREATE ACCOUNT</Text>
        )}
      </TouchableOpacity>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Already have an account?{" "}
        </Text>
        <Link href="/login" style={styles.link}>
          Login
        </Link>
      </View>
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
  logo: {
    color: "#FFD700",
    fontSize: 28,
    fontWeight: "900",
    textAlign: "center",
    marginBottom: 25,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "bold",
    textAlign: "center",
  },
  subtitle: {
    color: "#888888",
    textAlign: "center",
    marginBottom: 30,
    marginTop: 8,
  },
  input: {
    backgroundColor: "#101914",
    color: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#26352C",
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
  },
  button: {
    backgroundColor: "#1a1912",
    height: 48,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "#FFD700",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
  },
  buttonText: {
    color: "#FFD700",
    fontWeight: "bold",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 25,
  },
  footerText: {
    color: "#FFFFFF",
  },
  link: {
    color: "#FFD700",
  },
});
