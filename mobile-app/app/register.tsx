import { extractApiErrorMessage } from "@carpark/shared";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Button, HelperText, Surface, TextInput } from "react-native-paper";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useServices } from "@/contexts/ServiceContext";
import { SnackbarVariant } from "@/enums/snackbar-variant.enum";

/**
 * Driver account registration screen.
 */
export default function RegisterScreen() {
  const router = useRouter();
  const { services, showSnackbar } = useServices();

  const [email, setEmail] = useState<string>("");
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [firstname, setFirstname] = useState<string>("");
  const [lastname, setLastname] = useState<string>("");
  const [phoneNumber, setPhoneNumber] = useState<string>("");
  const [citizenId, setCitizenId] = useState<string>("");
  const [passwordVisible, setPasswordVisible] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleRegister = async () => {
    if (
      !email.trim() ||
      !username.trim() ||
      !password ||
      !firstname.trim() ||
      !lastname.trim() ||
      !phoneNumber.trim() ||
      !citizenId.trim()
    ) {
      setErrorMessage("Please fill in all required registration fields.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      await services.auth.register({
        email: email.trim(),
        username: username.trim(),
        password,
        firstname: firstname.trim(),
        lastname: lastname.trim(),
        phone_number: phoneNumber.trim(),
        citizen_id: citizenId.trim(),
      });
      showSnackbar(
        "Registration successful. Please sign in.",
        SnackbarVariant.SUCCESS,
      );
      router.replace("/");
    } catch (err) {
      const message = extractApiErrorMessage(err);
      setErrorMessage(message);
      showSnackbar(message, SnackbarVariant.ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Create Account" showBack />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Surface style={styles.card} elevation={1}>
            <TextInput
              label="Email"
              mode="outlined"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.input}
            />
            <TextInput
              label="Username"
              mode="outlined"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              style={styles.input}
            />
            <TextInput
              label="Password"
              mode="outlined"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!passwordVisible}
              right={
                <TextInput.Icon
                  icon={passwordVisible ? "eye-off" : "eye"}
                  onPress={() => setPasswordVisible((prev) => !prev)}
                />
              }
              style={styles.input}
            />
            <TextInput
              label="First Name"
              mode="outlined"
              value={firstname}
              onChangeText={setFirstname}
              style={styles.input}
            />
            <TextInput
              label="Last Name"
              mode="outlined"
              value={lastname}
              onChangeText={setLastname}
              style={styles.input}
            />
            <TextInput
              label="Phone Number"
              mode="outlined"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
              style={styles.input}
            />
            <TextInput
              label="Citizen ID"
              mode="outlined"
              value={citizenId}
              onChangeText={setCitizenId}
              style={styles.input}
            />

            {errorMessage ? (
              <HelperText type="error" visible>
                {errorMessage}
              </HelperText>
            ) : null}

            <Button
              mode="contained"
              onPress={() => void handleRegister()}
              loading={submitting}
              disabled={submitting}
              style={styles.submitButton}
            >
              Register
            </Button>

            <Button
              mode="text"
              onPress={() => router.replace("/")}
              disabled={submitting}
            >
              Already have an account? Sign In
            </Button>
          </Surface>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    gap: 10,
  },
  input: {
    backgroundColor: "#FFFFFF",
  },
  submitButton: {
    marginTop: 6,
  },
});
