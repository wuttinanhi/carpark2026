import RefreshIcon from "@mui/icons-material/Refresh";
import SaveIcon from "@mui/icons-material/Save";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActions from "@mui/material/CardActions";
import CardContent from "@mui/material/CardContent";
import CircularProgress from "@mui/material/CircularProgress";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { extractApiErrorMessage, type PricingSetting } from "@carpark/shared";
import { useNotification } from "../contexts/NotificationContext";
import { useServices } from "../contexts/ServiceContext";

interface PricingFormErrors {
  charge_within_hour?: string;
  charge_more_than_a_hour?: string;
  charge_more_than_a_day?: string;
}

function parseNonNegativeRate(rawValue: string): number | null {
  if (rawValue.trim().length === 0) {
    return null;
  }
  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return null;
  }
  return Math.round(parsed * 100) / 100;
}

/**
 * Administrator page for viewing and updating global parking fee tiers.
 */
export function PricingSettingsPage() {
  const { services } = useServices();
  const { showSuccess, showError } = useNotification();

  const [withinHour, setWithinHour] = useState("");
  const [moreThanHour, setMoreThanHour] = useState("");
  const [moreThanDay, setMoreThanDay] = useState("");
  const [errors, setErrors] = useState<PricingFormErrors>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const applyPricingValues = useCallback((pricing: PricingSetting) => {
    setWithinHour(String(pricing.charge_within_hour));
    setMoreThanHour(String(pricing.charge_more_than_a_hour));
    setMoreThanDay(String(pricing.charge_more_than_a_day));
    setErrors({});
  }, []);

  useEffect(() => {
    let active = true;

    services.pricing
      .getPricing()
      .then((pricing) => {
        if (active) {
          applyPricingValues(pricing);
        }
      })
      .catch((error) => {
        if (active) {
          showError(
            extractApiErrorMessage(error, "Failed to load pricing settings."),
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [services, applyPricingValues, showError, reloadTick]);

  function handleReload() {
    setLoading(true);
    setReloadTick((prev) => prev + 1);
  }

  function validate(): PricingSetting | null {
    const nextErrors: PricingFormErrors = {};
    const within = parseNonNegativeRate(withinHour);
    const hourly = parseNonNegativeRate(moreThanHour);
    const daily = parseNonNegativeRate(moreThanDay);

    if (within === null) {
      nextErrors.charge_within_hour = "Rate must be 0 or greater.";
    }
    if (hourly === null) {
      nextErrors.charge_more_than_a_hour = "Rate must be 0 or greater.";
    }
    if (daily === null) {
      nextErrors.charge_more_than_a_day = "Rate must be 0 or greater.";
    }

    setErrors(nextErrors);
    if (
      Object.keys(nextErrors).length > 0 ||
      within === null ||
      hourly === null ||
      daily === null
    ) {
      return null;
    }

    return {
      charge_within_hour: within,
      charge_more_than_a_hour: hourly,
      charge_more_than_a_day: daily,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = validate();
    if (!payload) {
      return;
    }

    setSaving(true);
    try {
      const updated = await services.pricing.adminUpdatePricing(payload);
      applyPricingValues(updated);
      showSuccess("Pricing settings updated.");
    } catch (error) {
      showError(
        extractApiErrorMessage(error, "Failed to save pricing settings."),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack spacing={3} sx={{ maxWidth: 640 }}>
      <Box>
        <Typography variant="h5">Pricing Settings</Typography>
        <Typography variant="body2" color="text.secondary">
          Configure parking fee rates applied when reservations end.
        </Typography>
      </Box>

      <Card>
        {loading ? (
          <CardContent sx={{ display: "flex", justifyContent: "center", py: 6 }}>
            <CircularProgress />
          </CardContent>
        ) : (
          <form onSubmit={(event) => void handleSubmit(event)} noValidate>
            <CardContent>
              <Stack spacing={2.5}>
                <TextField
                  label="Charge Within First Hour"
                  type="number"
                  value={withinHour}
                  onChange={(event) => setWithinHour(event.target.value)}
                  error={Boolean(errors.charge_within_hour)}
                  helperText={
                    errors.charge_within_hour ??
                    "Flat fee applied when duration is less than 1 hour."
                  }
                  slotProps={{
                    htmlInput: { min: 0, step: "0.01" },
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">THB</InputAdornment>
                      ),
                    },
                  }}
                  required
                  fullWidth
                  disabled={saving}
                />

                <TextField
                  label="Hourly Rate (1 to 23 Hours)"
                  type="number"
                  value={moreThanHour}
                  onChange={(event) => setMoreThanHour(event.target.value)}
                  error={Boolean(errors.charge_more_than_a_hour)}
                  helperText={
                    errors.charge_more_than_a_hour ??
                    "Per-hour fee applied when duration is 1 to 23 hours."
                  }
                  slotProps={{
                    htmlInput: { min: 0, step: "0.01" },
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">THB</InputAdornment>
                      ),
                    },
                  }}
                  required
                  fullWidth
                  disabled={saving}
                />

                <TextField
                  label="Daily Rate (24+ Hours)"
                  type="number"
                  value={moreThanDay}
                  onChange={(event) => setMoreThanDay(event.target.value)}
                  error={Boolean(errors.charge_more_than_a_day)}
                  helperText={
                    errors.charge_more_than_a_day ??
                    "Per-day fee applied when duration is 24 hours or longer."
                  }
                  slotProps={{
                    htmlInput: { min: 0, step: "0.01" },
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">THB</InputAdornment>
                      ),
                    },
                  }}
                  required
                  fullWidth
                  disabled={saving}
                />
              </Stack>
            </CardContent>
            <CardActions
              sx={{
                px: 2,
                pb: 2,
                justifyContent: "flex-end",
                gap: 1,
              }}
            >
              <Button
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={handleReload}
                disabled={saving || loading}
              >
                Reload
              </Button>
              <Button
                type="submit"
                variant="contained"
                startIcon={
                  saving ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <SaveIcon />
                  )
                }
                disabled={saving}
              >
                Save
              </Button>
            </CardActions>
          </form>
        )}
      </Card>
    </Stack>
  );
}
