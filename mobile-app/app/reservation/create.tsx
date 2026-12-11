import {
  extractApiErrorMessage,
  SortDirection,
  type Car,
  type ParkingLotAvailable,
} from "@carpark/shared";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  HelperText,
  List,
  RadioButton,
  Surface,
  Text,
} from "react-native-paper";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useServices } from "@/contexts/ServiceContext";
import { SnackbarVariant } from "@/enums/snackbar-variant.enum";

/**
 * Screen allowing drivers to choose a registered vehicle and an available parking lot.
 */
export default function CreateReservationScreen() {
  const router = useRouter();
  const { services, showSnackbar } = useServices();

  const [cars, setCars] = useState<Car[]>([]);
  const [lots, setLots] = useState<ParkingLotAvailable[]>([]);
  const [selectedCarId, setSelectedCarId] = useState<number | null>(null);
  const [selectedLotId, setSelectedLotId] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadOptions = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [carResult, lotResult] = await Promise.all([
        services.cars.listMine({
          page: 1,
          limit: 50,
          order_by: "id",
          sort_by: SortDirection.ASC,
        }),
        services.parkingLots.listAvailable(),
      ]);

      const availableLots = lotResult.filter(
        (lot) => lot.open_status && lot.available,
      );

      setCars(carResult.data);
      setLots(availableLots);
      setSelectedCarId((prev) =>
        prev && carResult.data.some((car) => car.id === prev)
          ? prev
          : (carResult.data[0]?.id ?? null),
      );
      setSelectedLotId((prev) =>
        prev && availableLots.some((lot) => lot.id === prev)
          ? prev
          : (availableLots[0]?.id ?? null),
      );
    } catch (err) {
      const message = extractApiErrorMessage(err);
      setErrorMessage(message);
      showSnackbar(message, SnackbarVariant.ERROR);
    } finally {
      setLoading(false);
    }
  }, [services, showSnackbar]);

  useEffect(() => {
    void loadOptions();
  }, [loadOptions]);

  const handleSubmit = async () => {
    if (selectedCarId === null || selectedLotId === null) {
      setErrorMessage("Please select both a vehicle and an available parking lot.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await services.reservations.create({
        car_id: selectedCarId,
        parking_lot_id: selectedLotId,
      });
      showSnackbar(
        `Reservation #${result.reservation.id} created`,
        SnackbarVariant.SUCCESS,
      );
      router.replace("/(tabs)/reservations");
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
      <ScreenHeader title="Create Reservation" showBack />

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Surface style={styles.section} elevation={1}>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              1. Select Vehicle
            </Text>
            {cars.length === 0 ? (
              <View style={styles.emptyBlock}>
                <Text variant="bodyMedium" style={styles.muted}>
                  You have no registered vehicles yet.
                </Text>
                <Button
                  mode="outlined"
                  onPress={() => router.replace("/(tabs)/cars")}
                >
                  Add a Vehicle
                </Button>
              </View>
            ) : (
              <RadioButton.Group
                value={selectedCarId !== null ? String(selectedCarId) : ""}
                onValueChange={(value) => setSelectedCarId(Number(value))}
              >
                {cars.map((car) => (
                  <List.Item
                    key={car.id}
                    title={car.license_plate}
                    description={car.car_type}
                    onPress={() => setSelectedCarId(car.id)}
                    left={() => (
                      <RadioButton value={String(car.id)} />
                    )}
                  />
                ))}
              </RadioButton.Group>
            )}
          </Surface>

          <Surface style={styles.section} elevation={1}>
            <View style={styles.sectionHeaderRow}>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                2. Select Available Parking Lot
              </Text>
              <Button mode="text" compact onPress={() => void loadOptions()}>
                Refresh
              </Button>
            </View>
            {lots.length === 0 ? (
              <Text variant="bodyMedium" style={styles.muted}>
                No open and available parking lots right now.
              </Text>
            ) : (
              <RadioButton.Group
                value={selectedLotId !== null ? String(selectedLotId) : ""}
                onValueChange={(value) => setSelectedLotId(Number(value))}
              >
                {lots.map((lot) => (
                  <List.Item
                    key={lot.id}
                    title={lot.location}
                    description={`Lot #${lot.id} - Available`}
                    onPress={() => setSelectedLotId(lot.id)}
                    left={() => (
                      <RadioButton value={String(lot.id)} />
                    )}
                  />
                ))}
              </RadioButton.Group>
            )}
          </Surface>

          {errorMessage ? (
            <HelperText type="error" visible>
              {errorMessage}
            </HelperText>
          ) : null}

          <Button
            mode="contained"
            onPress={() => void handleSubmit()}
            loading={submitting}
            disabled={
              submitting || selectedCarId === null || selectedLotId === null
            }
          >
            Confirm Reservation
          </Button>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  section: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontWeight: "600",
  },
  emptyBlock: {
    gap: 10,
    alignItems: "flex-start",
  },
  muted: {
    opacity: 0.7,
  },
});
