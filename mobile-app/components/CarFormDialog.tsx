import { extractApiErrorMessage, type Car } from "@carpark/shared";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Dialog, HelperText, Portal, TextInput } from "react-native-paper";
import { useServices } from "@/contexts/ServiceContext";
import { CarFormMode } from "@/enums/car-form-mode.enum";
import { SnackbarVariant } from "@/enums/snackbar-variant.enum";

export interface CarFormDialogProps {
  visible: boolean;
  mode: CarFormMode;
  initialCar: Car | null;
  onDismiss: () => void;
  onSuccess: () => Promise<void> | void;
}

/**
 * Modal dialog for registering a new vehicle or editing an existing vehicle.
 * @param props Dialog state, mode, initial vehicle, and callbacks.
 */
export function CarFormDialog({
  visible,
  mode,
  initialCar,
  onDismiss,
  onSuccess,
}: CarFormDialogProps) {
  const { services, showSnackbar } = useServices();
  const [licensePlate, setLicensePlate] = useState<string>("");
  const [carType, setCarType] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (visible) {
      setLicensePlate(initialCar?.license_plate ?? "");
      setCarType(initialCar?.car_type ?? "");
      setErrorMessage(null);
    }
  }, [visible, initialCar]);

  const handleSubmit = async () => {
    const trimmedPlate = licensePlate.trim();
    const trimmedType = carType.trim();

    if (!trimmedPlate || !trimmedType) {
      setErrorMessage("License plate and car type are required.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      if (mode === CarFormMode.ADD) {
        await services.cars.create({
          license_plate: trimmedPlate,
          car_type: trimmedType,
        });
        showSnackbar("Vehicle added", SnackbarVariant.SUCCESS);
      } else if (initialCar) {
        await services.cars.update(initialCar.id, {
          license_plate: trimmedPlate,
          car_type: trimmedType,
        });
        showSnackbar("Vehicle updated", SnackbarVariant.SUCCESS);
      }

      onDismiss();
      await onSuccess();
    } catch (err) {
      setErrorMessage(extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const title = mode === CarFormMode.ADD ? "Add Vehicle" : "Edit Vehicle";

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={submitting ? undefined : onDismiss}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content>
          <View style={styles.form}>
            <TextInput
              label="License Plate"
              mode="outlined"
              value={licensePlate}
              onChangeText={setLicensePlate}
              autoCapitalize="characters"
            />
            <TextInput
              label="Car Type"
              mode="outlined"
              placeholder="e.g. Sedan, SUV, Motorcycle"
              value={carType}
              onChangeText={setCarType}
            />
            {errorMessage ? (
              <HelperText type="error" visible>
                {errorMessage}
              </HelperText>
            ) : null}
          </View>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss} disabled={submitting}>
            Cancel
          </Button>
          <Button
            mode="contained"
            onPress={() => void handleSubmit()}
            loading={submitting}
            disabled={submitting}
          >
            Save
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 10,
  },
});
