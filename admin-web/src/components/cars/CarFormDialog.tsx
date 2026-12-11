import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useState, type FormEvent } from "react";
import type {
  AdminCreateCarDto,
  AdminUpdateCarDto,
  Car,
} from "@carpark/shared";
import { DialogMode } from "../../enums/dialog-mode.enum";

export interface CarFormDialogProps {
  open: boolean;
  mode: DialogMode;
  initialCar: Car | null;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (dto: AdminCreateCarDto | AdminUpdateCarDto) => Promise<void>;
}

interface CarFormErrors {
  ownerId?: string;
  licensePlate?: string;
  carType?: string;
}

/**
 * Modal dialog for administrators to create or update a registered vehicle.
 * @param props Dialog visibility, mode, initial vehicle values, and submit handler.
 */
export function CarFormDialog({
  open,
  mode,
  initialCar,
  submitting = false,
  onClose,
  onSubmit,
}: CarFormDialogProps) {
  const [ownerId, setOwnerId] = useState(
    initialCar ? String(initialCar.owner_id) : "",
  );
  const [licensePlate, setLicensePlate] = useState(
    initialCar?.license_plate ?? "",
  );
  const [carType, setCarType] = useState(initialCar?.car_type ?? "");
  const [errors, setErrors] = useState<CarFormErrors>({});

  function validate(): AdminCreateCarDto | null {
    const nextErrors: CarFormErrors = {};
    const parsedOwnerId = Number(ownerId.trim());
    if (!Number.isInteger(parsedOwnerId) || parsedOwnerId <= 0) {
      nextErrors.ownerId = "Enter a valid positive numeric user ID.";
    }

    const trimmedPlate = licensePlate.trim();
    if (!trimmedPlate) {
      nextErrors.licensePlate = "License plate is required.";
    }

    const trimmedType = carType.trim();
    if (!trimmedType) {
      nextErrors.carType = "Car type is required.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return null;
    }

    return {
      owner_id: parsedOwnerId,
      license_plate: trimmedPlate,
      car_type: trimmedType,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = validate();
    if (!payload) {
      return;
    }
    await onSubmit(payload);
  }

  return (
    <Dialog
      open={open}
      onClose={submitting ? undefined : onClose}
      maxWidth="xs"
      fullWidth
    >
      <form onSubmit={(event) => void handleSubmit(event)} noValidate>
        <DialogTitle>
          {mode === DialogMode.CREATE ? "Add Vehicle" : "Edit Vehicle"}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField
              label="Owner User ID"
              type="number"
              value={ownerId}
              onChange={(event) => setOwnerId(event.target.value)}
              error={Boolean(errors.ownerId)}
              helperText={errors.ownerId}
              slotProps={{ htmlInput: { min: 1, step: 1 } }}
              required
              autoFocus
              fullWidth
              disabled={submitting}
            />
            <TextField
              label="License Plate"
              value={licensePlate}
              onChange={(event) => setLicensePlate(event.target.value)}
              error={Boolean(errors.licensePlate)}
              helperText={errors.licensePlate}
              required
              fullWidth
              disabled={submitting}
            />
            <TextField
              label="Car Type"
              value={carType}
              onChange={(event) => setCarType(event.target.value)}
              error={Boolean(errors.carType)}
              helperText={errors.carType ?? "Example: Sedan, SUV, Hatchback"}
              required
              fullWidth
              disabled={submitting}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting}
            startIcon={
              submitting ? <CircularProgress size={16} color="inherit" /> : null
            }
          >
            {mode === DialogMode.CREATE ? "Create" : "Save"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
