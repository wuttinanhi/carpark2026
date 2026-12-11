import { extractApiErrorMessage } from "@carpark/shared";
import { Redirect, useRouter } from "expo-router";
import { useRef, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  ActivityIndicator,
  Button,
  HelperText,
  Surface,
  Text,
  TextInput,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { ApiUrlSection } from "@/components/ApiUrlSection";
import { useServices } from "@/contexts/ServiceContext";
import { SnackbarVariant } from "@/enums/snackbar-variant.enum";

/**
 * Driver sign-in screen with expandable API server URL settings.
 */
export default function LoginScreen() {
  const router = useRouter();
  const { isAuthenticated, isLoading, signIn, showSnackbar } = useServices();

  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [passwordVisible, setPasswordVisible] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const scrollViewRef = useRef<ScrollView | null>(null);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
        <Text variant="bodyMedium" style={styles.loadingLabel}>
          Restoring session...
        </Text>
      </View>
    );
  }

  if (isAuthenticated) {
    return <Redirect href="/(tabs)/reservations" />;
  }

  const handleLogin = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage("Email and password are required.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      await signIn({ email: trimmedEmail, password });
      showSnackbar("Signed in successfully", SnackbarVariant.SUCCESS);
      router.replace("/(tabs)/reservations");
    } catch (err) {
      const message = extractApiErrorMessage(err);
      setErrorMessage(message);
      showSnackbar(message, SnackbarVariant.ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  const scrollToEndSoon = () => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 150);
  };

  return (
    <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          <View style={styles.hero}>
            <Image
              source={require("../assets/images/parking_lot.png")}
              style={styles.logo}
              resizeMode="contain"
            />
            <Text variant="headlineSmall" style={styles.title}>
              CarPark 2026
            </Text>
            <Text variant="bodyMedium" style={styles.subtitle}>
              Sign in to reserve parking and manage your vehicles
            </Text>
          </View>

          <Surface style={styles.card} elevation={1}>
            <TextInput
              label="Email"
              mode="outlined"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              returnKeyType="next"
              style={styles.input}
            />

            <TextInput
              label="Password"
              mode="outlined"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!passwordVisible}
              returnKeyType="done"
              onFocus={scrollToEndSoon}
              onSubmitEditing={() => void handleLogin()}
              right={
                <TextInput.Icon
                  icon={passwordVisible ? "eye-off" : "eye"}
                  onPress={() => setPasswordVisible((prev) => !prev)}
                />
              }
              style={styles.input}
            />

            {errorMessage ? (
              <HelperText type="error" visible>
                {errorMessage}
              </HelperText>
            ) : null}

            <Button
              mode="contained"
              onPress={() => void handleLogin()}
              loading={submitting}
              disabled={submitting}
              style={styles.loginButton}
            >
              Sign In
            </Button>

            <Button
              mode="outlined"
              onPress={() => router.push("/register")}
              disabled={submitting}
            >
              Create Driver Account
            </Button>
          </Surface>

          <Surface style={styles.apiCard} elevation={1}>
            <ApiUrlSection onInputFocus={scrollToEndSoon} />
          </Surface>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F7FA",
    gap: 12,
  },
  loadingLabel: {
    opacity: 0.75,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
    paddingBottom: 48,
    gap: 16,
  },
  hero: {
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  logo: {
    width: 110,
    height: 110,
  },
  title: {
    fontWeight: "700",
  },
  subtitle: {
    textAlign: "center",
    opacity: 0.75,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    gap: 12,
  },
  input: {
    backgroundColor: "#FFFFFF",
  },
  loginButton: {
    marginTop: 4,
  },
  apiCard: {
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
  },
});
