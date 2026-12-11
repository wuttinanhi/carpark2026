import {
  formatBangkokDateTime,
  formatDuration,
  type ReservationRecord,
} from "@carpark/shared";
import { StyleSheet, View } from "react-native";
import { Button, Card, Chip, Divider, Text, useTheme } from "react-native-paper";

export interface ReservationCardProps {
  record: ReservationRecord;
  endingId: number | null;
  onEndReservation: (reservationId: number) => void;
}

/**
 * Displays a single parking reservation with lot, vehicle, duration, and end action.
 * @param props Reservation record and end-reservation handler.
 */
export function ReservationCard({
  record,
  endingId,
  onEndReservation,
}: ReservationCardProps) {
  const theme = useTheme();
  const { reservation, car, parking_lot: parkingLot } = record;
  const isActive = reservation.end_time === null;
  const isEnding = endingId === reservation.id;

  return (
    <Card mode="elevated" style={styles.card}>
      <Card.Content style={styles.content}>
        <View style={styles.headerRow}>
          <View style={styles.titleBlock}>
            <Text variant="titleMedium">
              {parkingLot ? parkingLot.location : "Removed Parking Lot"}
            </Text>
            <Text variant="bodySmall" style={styles.muted}>
              Reservation #{reservation.id}
            </Text>
          </View>
          <Chip
            compact
            mode="flat"
            style={
              isActive
                ? { backgroundColor: theme.colors.secondaryContainer }
                : { backgroundColor: theme.colors.surfaceVariant }
            }
          >
            {isActive ? "Active" : "Completed"}
          </Chip>
        </View>

        <Divider />

        <View style={styles.detailRow}>
          <Text variant="bodyMedium" style={styles.label}>
            Vehicle
          </Text>
          <Text variant="bodyMedium">
            {car ? `${car.license_plate} (${car.car_type})` : "Removed Vehicle"}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text variant="bodyMedium" style={styles.label}>
            Started
          </Text>
          <Text variant="bodyMedium">
            {formatBangkokDateTime(reservation.start_time)}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text variant="bodyMedium" style={styles.label}>
            Ended
          </Text>
          <Text variant="bodyMedium">
            {reservation.end_time
              ? formatBangkokDateTime(reservation.end_time)
              : "In progress"}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text variant="bodyMedium" style={styles.label}>
            Duration
          </Text>
          <Text variant="bodyMedium">
            {formatDuration(reservation.start_time, reservation.end_time)}
          </Text>
        </View>
      </Card.Content>

      {isActive ? (
        <Card.Actions>
          <Button
            mode="contained"
            onPress={() => onEndReservation(reservation.id)}
            loading={isEnding}
            disabled={endingId !== null}
          >
            End Reservation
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
  muted: {
    opacity: 0.65,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  label: {
    opacity: 0.7,
  },
});
