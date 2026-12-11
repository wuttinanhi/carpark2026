import type { Car } from "@carpark/shared";
import { StyleSheet, View } from "react-native";
import { Button, Card, Text } from "react-native-paper";

export interface CarCardProps {
  car: Car;
  onEdit: (car: Car) => void;
  onDelete: (car: Car) => void;
}

/**
 * Displays a registered vehicle owned by the user with edit and delete actions.
 * @param props Car record and edit/delete callbacks.
 */
export function CarCard({ car, onEdit, onDelete }: CarCardProps) {
  return (
    <Card mode="elevated" style={styles.card}>
      <Card.Content style={styles.content}>
        <View style={styles.row}>
          <View style={styles.info}>
            <Text variant="titleMedium">{car.license_plate}</Text>
            <Text variant="bodyMedium" style={styles.subtitle}>
              {car.car_type}
            </Text>
          </View>
        </View>
      </Card.Content>
      <Card.Actions>
        <Button mode="outlined" onPress={() => onEdit(car)}>
          Edit
        </Button>
        <Button
          mode="text"
          textColor="#B71C1C"
          onPress={() => onDelete(car)}
        >
          Delete
        </Button>
      </Card.Actions>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
  },
  content: {
    paddingBottom: 4,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  info: {
    gap: 2,
  },
  subtitle: {
    opacity: 0.75,
  },
});
