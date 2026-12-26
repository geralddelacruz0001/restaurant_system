
import { Link, useRouter } from "expo-router";
import Head from "expo-router/head";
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

export default function LoginScreen() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      message("Please enter your email and password.");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (error) {
      message(error.message);
      return;
    }

    router.replace("/");
  };

  return (
    <>
      <Head>
        <title>GeraldZone | Sign In</title>
        <meta
          name="description"
          content="Sign in to your GeraldZone account to browse meals, manage your cart, and track orders."
        />
      </Head>
      <View style={styles.container}>
      <Text style={styles.logo}>ZONE</Text>
      <Text style={styles.title}>Welcome Back</Text>
      <Text style={styles.subtitle}>Sign in to continue</Text>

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
        placeholder="Password"
        placeholderTextColor="#888"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity
        style={styles.button}
        onPress={handleLogin}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFD700" />
        ) : (
          <Text style={styles.buttonText}>LOGIN</Text>
        )}
      </TouchableOpacity>

      <Link href="/forgot-password" style={styles.link}>
        Forgot Password?
      </Link>

      <View style={styles.footer}>
        <Text style={styles.footerText}>No account yet?    </Text>
        <Link href="/register" style={styles.link}>
          Register
        </Link>
      </View>
    </View>
    </>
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
  link: {
    color: "#FFD700",
    textAlign: "center",
    marginTop: 20,
  },
  footer: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 25,
  },
  footerText: {
    marginTop: 20,
    color: "#FFFFFF",
  },
});
