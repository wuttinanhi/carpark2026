import { useRouter } from "expo-router";
import React from "react";
import { Button } from "react-native-paper";

export const GoToInvoicePageButton = () => {
  const router = useRouter();

  function gotoInvoicePage() {
    // TODO
    // router.navigate("/invoice");
  }

  return (
    <Button mode="contained" onPress={gotoInvoicePage}>
      My Invoice
    </Button>
  );
};
