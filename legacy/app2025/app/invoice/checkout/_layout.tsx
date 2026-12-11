import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";

import { ServiceContext } from "@/contexts/service.context";
import { StripeProvider } from "@stripe/stripe-react-native";
import { Slot } from "expo-router";
import { useContext, useEffect, useState } from "react";
import Toast from "react-native-toast-message";

export default function TabLayout() {
  const [publishableKey, setPublishableKey] = useState("");

  const serviceContext = useContext(ServiceContext);

  const fetchPublishableKey = async () => {
    const result = await serviceContext.paymentService.getStripePublicKey();

    console.log("checkout getStripePublicKey", result);
    setPublishableKey(result.key);
  };

  useEffect(() => {
    fetchPublishableKey();
  }, []);

  return (
    <>
      <StripeProvider
        publishableKey={publishableKey}
        // merchantIdentifier="merchant.identifier" // required for Apple Pay
        // urlScheme="your-url-scheme" // required for 3D Secure and bank redirects
      >
        {/* Your app code here */}

        <Slot />

        <StatusBar style="auto" />
        <Toast />
      </StripeProvider>
    </>
  );
}
