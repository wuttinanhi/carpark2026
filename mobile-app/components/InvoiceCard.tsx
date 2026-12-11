import {
  formatBangkokDateTime,
  formatThb,
  InvoiceStatus,
  type InvoiceWithUser,
} from "@carpark/shared";
import { StyleSheet, View } from "react-native";
import { Button, Card, Chip, Divider, Text } from "react-native-paper";

export interface InvoiceCardProps {
  record: InvoiceWithUser;
  onPayPress: (invoiceId: number) => void;
}

interface InvoiceStatusBadgeStyle {
  label: string;
  backgroundColor: string;
  textColor: string;
}

const INVOICE_STATUS_STYLES: Record<InvoiceStatus, InvoiceStatusBadgeStyle> = {
  [InvoiceStatus.UNPAID]: {
    label: "Unpaid",
    backgroundColor: "#FFF3E0",
    textColor: "#E65100",
  },
  [InvoiceStatus.PAID]: {
    label: "Paid",
    backgroundColor: "#E8F5E9",
    textColor: "#1B5E20",
  },
  [InvoiceStatus.CANCELED]: {
    label: "Canceled",
    backgroundColor: "#FFEBEE",
    textColor: "#B71C1C",
  },
  [InvoiceStatus.REFUNDED]: {
    label: "Refunded",
    backgroundColor: "#E3F2FD",
    textColor: "#0D47A1",
  },
};

/**
 * Displays a driver's parking invoice with status chip, details, and Pay Now action for unpaid invoices.
 * @param props Invoice record and checkout navigation callback.
 */
export function InvoiceCard({ record, onPayPress }: InvoiceCardProps) {
  const { invoice } = record;
  const badgeStyle = INVOICE_STATUS_STYLES[invoice.status];
  const isUnpaid = invoice.status === InvoiceStatus.UNPAID;

  return (
    <Card mode="elevated" style={styles.card}>
      <Card.Content style={styles.content}>
        <View style={styles.headerRow}>
          <View style={styles.titleBlock}>
            <Text variant="titleLarge" style={styles.amount}>
              {formatThb(invoice.charge_amount)}
            </Text>
            <Text variant="bodySmall" style={styles.muted}>
              Invoice #{invoice.id}
            </Text>
          </View>
          <Chip
            compact
            mode="flat"
            style={{ backgroundColor: badgeStyle.backgroundColor }}
            textStyle={{ color: badgeStyle.textColor, fontWeight: "600" }}
          >
            {badgeStyle.label}
          </Chip>
        </View>

        <Divider />

        <View style={styles.detailRow}>
          <Text variant="bodyMedium" style={styles.label}>
            Reservation
          </Text>
          <Text variant="bodyMedium">#{invoice.reservation_id}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text variant="bodyMedium" style={styles.label}>
            Issued
          </Text>
          <Text variant="bodyMedium">
            {formatBangkokDateTime(invoice.create_date)}
          </Text>
        </View>

        <View style={styles.descriptionBlock}>
          <Text variant="bodyMedium" style={styles.label}>
            Description
          </Text>
          <Text variant="bodyMedium">
            {invoice.description.trim().length > 0 ? invoice.description : "-"}
          </Text>
        </View>
      </Card.Content>

      {isUnpaid ? (
        <Card.Actions>
          <Button
            mode="contained"
            icon="credit-card-outline"
            onPress={() => onPayPress(invoice.id)}
          >
            Pay Now
          </Button>
        </Card.Actions>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
  },
  content: {
    gap: 8,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  amount: {
    fontWeight: "700",
  },
  muted: {
    opacity: 0.65,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  descriptionBlock: {
    gap: 2,
  },
  label: {
    opacity: 0.7,
  },
});
