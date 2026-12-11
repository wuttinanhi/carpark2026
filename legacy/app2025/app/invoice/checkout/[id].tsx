import { ServiceContext } from "@/contexts/service.context";
import { useStripe } from "@stripe/stripe-react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useContext, useEffect } from "react";
import { Alert, View } from "react-native";
import { Text } from "react-native-paper";
import { Screen } from "react-native-screens";
import { defaultStyles } from "../../../styles/default.style";

export default function InvoiceCheckoutScreen() {
  const serviceContext = useContext(ServiceContext);

  const router = useRouter();

  const { id } = useLocalSearchParams();
  const invoiceId = Number(id);

  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  const initializePaymentSheet = async () => {
    try {
      console.log("InvoiceCheckoutScreen->invoiceId", invoiceId);

      const intentResult = await serviceContext.paymentService.payInvoice(
        invoiceId
      );

      console.log("intentResult", intentResult);

      const stripeClientSecret = intentResult.stripe_client_secret;

      const { error: initPaymentSheetError } = await initPaymentSheet({
        paymentIntentClientSecret: stripeClientSecret,
        merchantDisplayName: "Car Parking Reservation",
        allowsDelayedPaymentMethods: true,
      });

      if (initPaymentSheetError) {
        Alert.alert(
          `Payment Error`,
          `${initPaymentSheetError.message} (Error Code: code: ${initPaymentSheetError.code})`
        );

        router.back();
        return;
      }

      const { error: presentPaymentSheetError } = await presentPaymentSheet();

      if (presentPaymentSheetError) {
        Alert.alert(
          "Error",
          `${presentPaymentSheetError.message} (${presentPaymentSheetError.code})`
        );
      } else {
        Alert.alert("Success", "Transaction completed.");
      }

      router.back();
    } catch (error) {
      if (error instanceof Error) {
        Alert.alert("Error", error.message);
        router.back();
      }
    }
  };

  async function run() {
    await initializePaymentSheet();
  }

  useEffect(() => {
    run();
  }, []);

  return (
    <Screen>
      <View style={defaultStyles.mt20}>
        <Text variant="titleMedium" style={defaultStyles.textCenter}>
          Processing payment...
        </Text>
      </View>
    </Screen>
  );
}
