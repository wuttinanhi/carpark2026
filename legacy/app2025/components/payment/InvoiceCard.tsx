import { defaultStyles } from "@/styles/default.style";
import { IInvoice } from "car-parking-reservation-library";
import { useRouter } from "expo-router";
import React from "react";
import { Button, Card, Text } from "react-native-paper";

export interface InvoiceCardProps {
  invoice: IInvoice;
}

export const InvoiceCard = (props: InvoiceCardProps) => {
  const router = useRouter();

  function gotoInvoiceCheckoutPage() {
    router.navigate(`/invoice/checkout/${props.invoice.id}`);
  }

  return (
    <Card style={defaultStyles.mb05}>
      <Card.Title
        title={`Invoice #${props.invoice.id}`}
        subtitle={`Date: ${props.invoice.create_date}`}
        titleVariant="titleLarge"
      />

      <Card.Content>
        <Text variant="bodyMedium">Amount: {props.invoice.charge_amount}</Text>
        <Text variant="bodyMedium">
          Reservation ID: {props.invoice.reservation_id}
        </Text>
      </Card.Content>

      <Card.Actions>
        <Button mode="text">{props.invoice.status}</Button>
        <Button
          mode="contained"
          onPress={gotoInvoiceCheckoutPage}
          disabled={props.invoice.status !== "UNPAID"}
        >
          Pay
        </Button>
      </Card.Actions>
    </Card>
  );
};
