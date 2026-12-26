import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../../lib/supabase";

export default function ResetPasswordScreen() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [sessionReady, setSessionReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(
    "Open the password reset link sent to your email to activate this form."
  );
  const [messageType, setMessageType] = useState<"info" | "error" | "success">("info");

  const recoveryTask = useRef<Promise<void> | null>(null);

  const processRecoveryUrl = useCallback((url: string) => {
    if (recoveryTask.current) {
      return recoveryTask.current;
    }

    recoveryTask.current = (async () => {
      try {
        const parsed = new URL(url);
        const params = new URLSearchParams(parsed.hash.replace(/^#/, ""));

        const accessToken = params.get("access_token");
        const refreshToken = params.get("refresh_token");
        const errorDescription =
          params.get("error_description") ||
          parsed.searchParams.get("error_description");

        if (errorDescription) {
          throw new Error(errorDescription);
        }

        if (!accessToken || !refreshToken) {
          setMessage(
            "Recovery link not detected. Open the Reset Password link from your email."
          );
          setMessageType("info");
          return;
        }

        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        if (error) {
          throw error;
        }

        setSessionReady(true);
        setMessage("Recovery verified. You can now choose a new password.");
        setMessageType("success");

        if (Platform.OS === "web" && typeof window !== "undefined") {
          window.history.replaceState(
            null,
            document.title,
            window.location.pathname + window.location.search
          );
        }
      } catch (error) {
        setSessionReady(false);
        setMessage(
          error instanceof Error
            ? error.message
            : "Unable to verify your recovery link."
        );
        setMessageType("error");
      } finally {
        setChecking(false);
      }
    })();

    return recoveryTask.current;
  }, []);

  useEffect(() => {
    let active = true;
    let subscription: { remove: () => void } | undefined;

    const initialize = async () => {
      try {
        if (Platform.OS === "web") {
          if (typeof window !== "undefined" && window.location.hash) {
            await processRecoveryUrl(window.location.href);
          } else {
            setMessage(
              "Open the Reset Password link from your email to activate password recovery."
            );
            setChecking(false);
          }
          return;
        }

        const initialUrl = await Linking.getInitialURL();

        if (initialUrl) {
          await processRecoveryUrl(initialUrl);
        } else {
          setMessage(
            "Open the Reset Password link from your email to activate password recovery."
          );
          setChecking(false);
        }

        subscription = Linking.addEventListener("url", ({ url }) => {
          void processRecoveryUrl(url);
        });
      } catch {
        if (active) {
          setMessage("Unable to read the recovery link. Please try again.");
          setMessageType("error");
          setChecking(false);
        }
      }
    };

    void initialize();

    return () => {
      active = false;
      subscription?.remove();
    };
  }, [processRecoveryUrl]);

  const handleUpdatePassword = async () => {
    if (!sessionReady) {
      setMessage("Please open a valid password recovery link first.");
      setMessageType("error");
      return;
    }

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      setMessageType("error");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      setMessageType("error");
      return;
    }

    try {
      setSaving(true);
      setMessage("");

      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) {
        throw error;
      }

      setMessage("Password successfully updated. Redirecting to login...");
      setMessageType("success");

      await supabase.auth.signOut();
      router.replace("/login");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to update your password."
      );
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Reset Password</Text>

        <Text style={styles.subtitle}>
          Create a new password for your Zone account.
        </Text>

        {checking && (
          <View style={styles.loading}>
            <ActivityIndicator color="#FFD700" />
            <Text style={styles.loadingText}>Verifying recovery link...</Text>
          </View>
        )}

        <Text style={styles.label}>New Password</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter new password"
          placeholderTextColor="#777777"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          editable={!saving}
        />

        <Text style={styles.label}>Confirm Password</Text>
        <TextInput
          style={styles.input}
          placeholder="Confirm new password"
          placeholderTextColor="#777777"
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          autoCapitalize="none"
          editable={!saving}
        />

        {!!message && (
          <Text
            style={[
              styles.message,
              messageType === "error" && styles.errorMessage,
              messageType === "success" && styles.successMessage,
            ]}
          >
            {message}
          </Text>
        )}

        <TouchableOpacity
          style={[
            styles.button,
            (!sessionReady || saving || checking) && styles.disabledButton,
          ]}
          onPress={handleUpdatePassword}
          disabled={!sessionReady || saving || checking}
        >
          {saving ? (
            <ActivityIndicator color="#101010" />
          ) : (
            <Text style={styles.buttonText}>Update Password</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.replace("/login")}
        >
          <Text style={styles.backText}>Back to Login</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#101914",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 430,
    backgroundColor: "#1a1912",
    borderWidth: 1,
    borderColor: "#FFD700",
    borderRadius: 18,
    padding: 24,
  },
  title: {
    color: "#FFD700",
    fontSize: 27,
    fontWeight: "bold",
    marginBottom: 10,
  },
  subtitle: {
    color: "#aaaaaa",
    fontSize: 14,
    marginBottom: 25,
    lineHeight: 21,
  },
  label: {
    color: "#FFD700",
    fontSize: 13,
    fontWeight: "bold",
    marginBottom: 8,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: "#514a24",
    borderRadius: 9,
    paddingHorizontal: 13,
    color: "#ffffff",
    backgroundColor: "#101914",
    marginBottom: 18,
  },
  message: {
    color: "#bbbbbb",
    fontSize: 12,
    lineHeight: 19,
    marginBottom: 16,
  },
  errorMessage: {
    color: "#ff7777",
  },
  successMessage: {
    color: "#72e6a0",
  },
  loading: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
    gap: 10,
  },
  loadingText: {
    color: "#FFD700",
    fontSize: 12,
  },
  button: {
    backgroundColor: "#FFD700",
    height: 48,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 5,
  },
  disabledButton: {
    opacity: 0.45,
  },
  buttonText: {
    color: "#101010",
    fontWeight: "bold",
    fontSize: 14,
  },
  backButton: {
    alignItems: "center",
    marginTop: 20,
  },
  backText: {
    color: "#FFD700",
    fontSize: 13,
  },
});
