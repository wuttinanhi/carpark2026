import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import { useState, type FormEvent } from "react";
import type {
  CreateParkingLotDto,
  ParkingLotDetail,
  UpdateParkingLotDto,
} from "@carpark/shared";
import { DialogMode } from "../../enums/dialog-mode.enum";

export interface ParkingLotFormDialogProps {
  open: boolean;
  mode: DialogMode;
  initialLot: ParkingLotDetail | null;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (
    dto: CreateParkingLotDto | UpdateParkingLotDto,
  ) => Promise<void>;
}

/**
 * Modal dialog for creating or updating a parking lot's location and open status.
 * @param props Dialog visibility, mode, initial lot values, and submit handler.
 */
export function ParkingLotFormDialog({
  open,
  mode,
  initialLot,
  submitting = false,
  onClose,
  onSubmit,
}: ParkingLotFormDialogProps) {
  const [location, setLocation] = useState(initialLot?.location ?? "");
  const [openStatus, setOpenStatus] = useState(
    initialLot?.open_status ?? true,
  );
  const [locationError, setLocationError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = location.trim();
    if (!trimmed) {
      setLocationError("Location is required.");
      return;
    }
    setLocationError(null);
    await onSubmit({
      location: trimmed,
      open_status: openStatus,
    });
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
          {mode === DialogMode.CREATE ? "Add Parking Lot" : "Edit Parking Lot"}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField
              label="Location"
              value={location}
              onChange={(event) => {
                setLocation(event.target.value);
                if (locationError) {
                  setLocationError(null);
                }
              }}
              error={Boolean(locationError)}
              helperText={locationError ?? "Example: Floor 1 - Zone A"}
              required
              autoFocus
              fullWidth
              disabled={submitting}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={openStatus}
                  onChange={(event) => setOpenStatus(event.target.checked)}
                  disabled={submitting}
                />
              }
              label={openStatus ? "Open for reservations" : "Closed"}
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
