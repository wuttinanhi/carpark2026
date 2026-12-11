import { extractApiErrorMessage } from "@carpark/shared";
import {
  PaymentSheetError,
  StripeProvider,
  useStripe,
} from "@stripe/stripe-react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Card, Icon, Text } from "react-native-paper";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useServices } from "@/contexts/ServiceContext";
import { SnackbarVariant } from "@/enums/snackbar-variant.enum";

const MERCHANT_DISPLAY_NAME = "Car Parking Reservation";

interface CheckoutFlowProps {
  invoiceId: number;
}

/**
 * Inner checkout flow running under StripeProvider to initialize and present Stripe PaymentSheet.
 * @param props Validated invoice ID to pay.
 */
function CheckoutFlow({ invoiceId }: CheckoutFlowProps) {
  const router = useRouter();
  const { services, showSnackbar } = useServices();
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  const [processing, setProcessing] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const hasAutoStarted = useRef<boolean>(false);

  const runPaymentSheet = useCallback(async () => {
    setProcessing(true);
    setErrorMessage(null);

    try {
      const { stripe_client_secret } = await services.payments.payInvoice(
        invoiceId,
      );

      const { error: initError } = await initPaymentSheet({
        paymentIntentClientSecret: stripe_client_secret,
        merchantDisplayName: MERCHANT_DISPLAY_NAME,
        allowsDelayedPaymentMethods: true,
      });

      if (initError) {
        const message = initError.localizedMessage ?? initError.message;
        setErrorMessage(message);
        showSnackbar(message, SnackbarVariant.ERROR);
        setProcessing(false);
        return;
      }

      const { error: presentError } = await presentPaymentSheet();
      if (presentError) {
        if (presentError.code === PaymentSheetError.Canceled) {
          showSnackbar("Payment canceled", SnackbarVariant.INFO);
          router.back();
          return;
        }
        const message = presentError.localizedMessage ?? presentError.message;
        setErrorMessage(message);
        showSnackbar(message, SnackbarVariant.ERROR);
        setProcessing(false);
        return;
      }

      showSnackbar(
        `Invoice #${invoiceId} paid successfully`,
        SnackbarVariant.SUCCESS,
      );
      router.back();
    } catch (err) {
      const message = extractApiErrorMessage(err);
      setErrorMessage(message);
      showSnackbar(message, SnackbarVariant.ERROR);
      setProcessing(false);
    }
  }, [initPaymentSheet, invoiceId, presentPaymentSheet, router, services, showSnackbar]);

  useEffect(() => {
    if (hasAutoStarted.current) {
      return;
    }
    hasAutoStarted.current = true;
    void runPaymentSheet();
  }, [runPaymentSheet]);

  return (
    <Card mode="elevated" style={styles.card}>
      <Card.Content style={styles.cardContent}>
        {processing ? (
          <>
            <ActivityIndicator size="large" />
            <Text variant="titleMedium" style={styles.centerText}>
              Preparing Stripe Checkout
            </Text>
            <Text variant="bodyMedium" style={styles.muted}>
              Initializing payment sheet for Invoice #{invoiceId}...
            </Text>
          </>
        ) : (
          <>
            <Icon source="alert-circle-outline" size={44} color="#B71C1C" />
            <Text variant="titleMedium" style={styles.centerText}>
              Payment Could Not Be Completed
            </Text>
            <Text variant="bodyMedium" style={styles.errorText}>
              {errorMessage ?? "An unexpected error occurred during checkout."}
            </Text>
          </>
        )}
      </Card.Content>

      {!processing ? (
        <Card.Actions style={styles.actions}>
          <Button mode="outlined" onPress={() => router.back()}>
            Back
          </Button>
          <Button
            mode="contained"
            icon="refresh"
            onPress={() => void runPaymentSheet()}
          >
            Try Again
          </Button>
        </Card.Actions>
      ) : null}
    </Card>
  );
}

/**
 * Stripe PaymentSheet checkout screen for settling an unpaid parking invoice.
 */
export default function InvoiceCheckoutScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { services, showSnackbar } = useServices();

  const invoiceId = Number(id);
  const isValidInvoiceId = Number.isInteger(invoiceId) && invoiceId > 0;

  const [publishableKey, setPublishableKey] = useState<string | null>(null);
  const [loadingKey, setLoadingKey] = useState<boolean>(isValidInvoiceId);
  const [keyError, setKeyError] = useState<string | null>(null);

  const loadPublishableKey = useCallback(async () => {
    if (!isValidInvoiceId) {
      return;
    }
    setLoadingKey(true);
    setKeyError(null);
    try {
      const response = await services.payments.getStripePublicKey();
      if (!response.key) {
        throw new Error("Stripe publishable key is not configured.");
      }
      setPublishableKey(response.key);
    } catch (err) {
      const message = extractApiErrorMessage(err);
      setKeyError(message);
      showSnackbar(message, SnackbarVariant.ERROR);
    } finally {
      setLoadingKey(false);
    }
  }, [isValidInvoiceId, services, showSnackbar]);

  useEffect(() => {
    void loadPublishableKey();
  }, [loadPublishableKey]);

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={isValidInvoiceId ? `Pay Invoice #${invoiceId}` : "Invoice Checkout"}
        showBack
      />

      <View style={styles.body}>
        {!isValidInvoiceId ? (
          <Card mode="elevated" style={styles.card}>
            <Card.Content style={styles.cardContent}>
              <Icon source="alert-circle-outline" size={44} color="#B71C1C" />
              <Text variant="titleMedium" style={styles.centerText}>
                Invalid Invoice ID
              </Text>
              <Text variant="bodyMedium" style={styles.muted}>
                Unable to determine which invoice to pay.
              </Text>
            </Card.Content>
            <Card.Actions style={styles.actions}>
              <Button mode="contained" onPress={() => router.back()}>
                Back to Invoices
              </Button>
            </Card.Actions>
          </Card>
        ) : loadingKey ? (
          <Card mode="elevated" style={styles.card}>
            <Card.Content style={styles.cardContent}>
              <ActivityIndicator size="large" />
              <Text variant="titleMedium" style={styles.centerText}>
                Connecting to Stripe
              </Text>
              <Text variant="bodyMedium" style={styles.muted}>
                Loading payment configuration...
              </Text>
            </Card.Content>
          </Card>
        ) : keyError || !publishableKey ? (
          <Card mode="elevated" style={styles.card}>
            <Card.Content style={styles.cardContent}>
              <Icon source="alert-circle-outline" size={44} color="#B71C1C" />
              <Text variant="titleMedium" style={styles.centerText}>
                Checkout Unavailable
              </Text>
              <Text variant="bodyMedium" style={styles.errorText}>
                {keyError ?? "Stripe publishable key is missing."}
              </Text>
            </Card.Content>
            <Card.Actions style={styles.actions}>
              <Button mode="outlined" onPress={() => router.back()}>
                Back
              </Button>
              <Button
                mode="contained"
                icon="refresh"
                onPress={() => void loadPublishableKey()}
              >
                Retry
              </Button>
            </Card.Actions>
          </Card>
        ) : (
          <StripeProvider publishableKey={publishableKey}>
            <CheckoutFlow invoiceId={invoiceId} />
          </StripeProvider>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  body: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: "#FFFFFF",
  },
  cardContent: {
    alignItems: "center",
    gap: 12,
    paddingVertical: 24,
  },
  centerText: {
    textAlign: "center",
  },
  muted: {
    textAlign: "center",
    opacity: 0.7,
  },
  errorText: {
    textAlign: "center",
    color: "#B71C1C",
  },
  actions: {
    justifyContent: "flex-end",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
});
