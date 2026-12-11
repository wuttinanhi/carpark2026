import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useMemo, useState, type FormEvent } from "react";
import type { CreateParkingLotDto } from "@carpark/shared";

const DEFAULT_PREFIX = "Building 1 Floor 1 Lot ";
const DEFAULT_START_NUMBER = 1;
const DEFAULT_COUNT = 5;
const MIN_COUNT = 1;
const MAX_COUNT = 50;
const MAX_PREVIEW_CHIPS = 8;

export interface BulkCreateParkingLotsDialogProps {
  open: boolean;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (dtos: CreateParkingLotDto[]) => Promise<void>;
}

/**
 * Generates sequential parking lot location labels from a prefix, start index, and count.
 * @param prefix Location prefix placed before each lot number.
 * @param startNumber Starting sequence number.
 * @param count Number of parking lots to generate.
 */
function buildLocationNames(
  prefix: string,
  startNumber: number,
  count: number,
): string[] {
  const trimmedPrefix = prefix.trim();
  if (!trimmedPrefix || count < MIN_COUNT || count > MAX_COUNT || startNumber < 1) {
    return [];
  }

  // Preserve a single trailing space when the prefix does not end with a separator.
  const separator = /[-_\s]$/.test(prefix) ? "" : " ";
  const names: string[] = [];
  for (let index = 0; index < count; index += 1) {
    names.push(`${trimmedPrefix}${separator}${startNumber + index}`);
  }
  return names;
}

/**
 * Modal dialog for generating and creating multiple sequential parking lots in one step.
 * @param props Dialog visibility, submitting state, close callback, and batch submit handler.
 */
export function BulkCreateParkingLotsDialog({
  open,
  submitting = false,
  onClose,
  onSubmit,
}: BulkCreateParkingLotsDialogProps) {
  const [prefix, setPrefix] = useState(DEFAULT_PREFIX);
  const [startNumberInput, setStartNumberInput] = useState(
    String(DEFAULT_START_NUMBER),
  );
  const [countInput, setCountInput] = useState(String(DEFAULT_COUNT));
  const [openStatus, setOpenStatus] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  const parsedStart = Number.parseInt(startNumberInput, 10);
  const parsedCount = Number.parseInt(countInput, 10);

  const previewLocations = useMemo(() => {
    if (!Number.isInteger(parsedStart) || !Number.isInteger(parsedCount)) {
      return [];
    }
    return buildLocationNames(prefix, parsedStart, parsedCount);
  }, [prefix, parsedStart, parsedCount]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!prefix.trim()) {
      setValidationError("Location prefix is required.");
      return;
    }
    if (!Number.isInteger(parsedStart) || parsedStart < 1) {
      setValidationError("Start number must be at least 1.");
      return;
    }
    if (
      !Number.isInteger(parsedCount) ||
      parsedCount < MIN_COUNT ||
      parsedCount > MAX_COUNT
    ) {
      setValidationError(
        `Count must be between ${MIN_COUNT} and ${MAX_COUNT}.`,
      );
      return;
    }

    const locations = buildLocationNames(prefix, parsedStart, parsedCount);
    setValidationError(null);
    await onSubmit(
      locations.map((location) => ({
        location,
        open_status: openStatus,
      })),
    );
  }

  const visiblePreview = previewLocations.slice(0, MAX_PREVIEW_CHIPS);
  const hiddenPreviewCount = Math.max(
    0,
    previewLocations.length - MAX_PREVIEW_CHIPS,
  );

  return (
    <Dialog
      open={open}
      onClose={submitting ? undefined : onClose}
      maxWidth="sm"
      fullWidth
    >
      <form onSubmit={(event) => void handleSubmit(event)} noValidate>
        <DialogTitle>Bulk Create Parking Lots</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField
              label="Location Prefix"
              value={prefix}
              onChange={(event) => {
                setPrefix(event.target.value);
                if (validationError) {
                  setValidationError(null);
                }
              }}
              helperText="Example: Building 1 Floor 1 Lot or Zone A-"
              required
              autoFocus
              fullWidth
              disabled={submitting}
            />

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                label="Start Number"
                type="number"
                value={startNumberInput}
                onChange={(event) => {
                  setStartNumberInput(event.target.value);
                  if (validationError) {
                    setValidationError(null);
                  }
                }}
                slotProps={{ htmlInput: { min: 1 } }}
                required
                fullWidth
                disabled={submitting}
              />
              <TextField
                label="Count"
                type="number"
                value={countInput}
                onChange={(event) => {
                  setCountInput(event.target.value);
                  if (validationError) {
                    setValidationError(null);
                  }
                }}
                slotProps={{ htmlInput: { min: MIN_COUNT, max: MAX_COUNT } }}
                helperText={`Between ${MIN_COUNT} and ${MAX_COUNT}`}
                required
                fullWidth
                disabled={submitting}
              />
            </Stack>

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

            {validationError && (
              <Typography variant="body2" color="error">
                {validationError}
              </Typography>
            )}

            {previewLocations.length > 0 && (
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: 1.5,
                  bgcolor: "background.default",
                  border: "1px solid",
                  borderColor: "divider",
                }}
              >
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block", mb: 1, fontWeight: 600 }}
                >
                  Preview ({previewLocations.length} lots)
                </Typography>
                <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap" }}>
                  {visiblePreview.map((name) => (
                    <Chip key={name} size="small" label={name} variant="outlined" />
                  ))}
                  {hiddenPreviewCount > 0 && (
                    <Chip
                      size="small"
                      label={`+${hiddenPreviewCount} more`}
                      color="primary"
                      variant="outlined"
                    />
                  )}
                </Stack>
              </Box>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting || previewLocations.length === 0}
            startIcon={
              submitting ? <CircularProgress size={16} color="inherit" /> : null
            }
          >
            {previewLocations.length > 0
              ? `Create ${previewLocations.length} Lots`
              : "Create Lots"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
