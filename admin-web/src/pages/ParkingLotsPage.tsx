import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import DirectionsCarIcon from "@mui/icons-material/DirectionsCar";
import EditIcon from "@mui/icons-material/Edit";
import LocalParkingIcon from "@mui/icons-material/LocalParking";
import PersonIcon from "@mui/icons-material/Person";
import RefreshIcon from "@mui/icons-material/Refresh";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActions from "@mui/material/CardActions";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useCallback, useEffect, useState } from "react";
import {
  extractApiErrorMessage,
  SortDirection,
  type CreateParkingLotDto,
  type ParkingLotDetail,
  type UpdateParkingLotDto,
} from "@carpark/shared";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { ParkingLotFormDialog } from "../components/parking-lots/ParkingLotFormDialog";
import { useNotification } from "../contexts/NotificationContext";
import { useServices } from "../contexts/ServiceContext";
import { DialogMode } from "../enums/dialog-mode.enum";

const PARKING_LOTS_FETCH_LIMIT = 200;

/**
 * Administrator view for managing parking lots and inspecting live occupancy.
 */
export function ParkingLotsPage() {
  const { services } = useServices();
  const { showSuccess, showError } = useNotification();

  const [lots, setLots] = useState<ParkingLotDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<DialogMode>(DialogMode.CREATE);
  const [dialogKey, setDialogKey] = useState(0);
  const [selectedLot, setSelectedLot] = useState<ParkingLotDetail | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ParkingLotDetail | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);

  const reloadLots = useCallback(() => {
    setLoading(true);
    setRefreshTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    services.parkingLots
      .adminList({
        page: 1,
        limit: PARKING_LOTS_FETCH_LIMIT,
        order_by: "id",
        sort_by: SortDirection.ASC,
      })
      .then((response) => {
        if (active) {
          setLots(response.data);
        }
      })
      .catch((error) => {
        if (active) {
          showError(
            extractApiErrorMessage(error, "Failed to load parking lots."),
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
  }, [services, showError, refreshTick]);

  function openCreateDialog() {
    setDialogMode(DialogMode.CREATE);
    setSelectedLot(null);
    setDialogKey((prev) => prev + 1);
    setDialogOpen(true);
  }

  function openEditDialog(lot: ParkingLotDetail) {
    setDialogMode(DialogMode.UPDATE);
    setSelectedLot(lot);
    setDialogKey((prev) => prev + 1);
    setDialogOpen(true);
  }

  async function handleFormSubmit(
    dto: CreateParkingLotDto | UpdateParkingLotDto,
  ) {
    setSubmitting(true);
    try {
      if (dialogMode === DialogMode.CREATE) {
        await services.parkingLots.adminCreate(dto);
        showSuccess("Parking lot created.");
      } else if (selectedLot) {
        await services.parkingLots.adminUpdate(selectedLot.id, dto);
        showSuccess("Parking lot updated.");
      }
      setDialogOpen(false);
      reloadLots();
    } catch (error) {
      showError(
        extractApiErrorMessage(error, "Failed to save parking lot."),
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) {
      return;
    }
    setDeleting(true);
    try {
      await services.parkingLots.adminRemove(deleteTarget.id);
      showSuccess(`Parking lot "${deleteTarget.location}" deleted.`);
      setDeleteTarget(null);
      reloadLots();
    } catch (error) {
      showError(
        extractApiErrorMessage(error, "Failed to delete parking lot."),
      );
    } finally {
      setDeleting(false);
    }
  }

  const availableCount = lots.filter((lot) => lot.available).length;
  const openCount = lots.filter((lot) => lot.open_status).length;

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{
          alignItems: { xs: "flex-start", sm: "center" },
          justifyContent: "space-between",
        }}
      >
        <Box>
          <Typography variant="h5">Parking Lots</Typography>
          <Typography variant="body2" color="text.secondary">
            {lots.length} total, {openCount} open, {availableCount} available
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={reloadLots}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={openCreateDialog}
          >
            Add Parking Lot
          </Button>
        </Stack>
      </Stack>

      {loading && lots.length === 0 ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      ) : lots.length === 0 ? (
        <Card>
          <CardContent sx={{ py: 6, textAlign: "center" }}>
            <LocalParkingIcon
              color="disabled"
              sx={{ fontSize: 48, mb: 1 }}
            />
            <Typography variant="h6" gutterBottom>
              No parking lots configured
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Create your first parking lot to start accepting reservations.
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={openCreateDialog}
            >
              Add Parking Lot
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={2.5}>
          {lots.map((lot) => (
            <Grid key={lot.id} size={{ xs: 12, sm: 6, md: 4 }}>
              <Card
                sx={{
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <CardContent sx={{ flex: 1 }}>
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      mb: 1.5,
                    }}
                  >
                    <Typography variant="h6">{lot.location}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      #{lot.id}
                    </Typography>
                  </Stack>

                  <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
                    <Chip
                      size="small"
                      label={lot.open_status ? "Open" : "Closed"}
                      color={lot.open_status ? "success" : "default"}
                    />
                    <Chip
                      size="small"
                      label={lot.available ? "Available" : "Occupied"}
                      color={lot.available ? "info" : "warning"}
                      variant={lot.available ? "outlined" : "filled"}
                    />
                  </Stack>

                  {!lot.available && (lot.car || lot.user) ? (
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
                        sx={{ display: "block", mb: 0.75, fontWeight: 600 }}
                      >
                        Active Occupant
                      </Typography>
                      {lot.car && (
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ alignItems: "center", mb: 0.5 }}
                        >
                          <DirectionsCarIcon fontSize="small" color="action" />
                          <Typography variant="body2">
                            {lot.car.license_plate} ({lot.car.car_type})
                          </Typography>
                        </Stack>
                      )}
                      {lot.user && (
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ alignItems: "center" }}
                        >
                          <PersonIcon fontSize="small" color="action" />
                          <Typography variant="body2" noWrap>
                            {lot.user.username} ({lot.user.email})
                          </Typography>
                        </Stack>
                      )}
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      {lot.open_status
                        ? "Ready for incoming vehicle reservations."
                        : "Closed to new reservations."}
                    </Typography>
                  )}
                </CardContent>
                <Divider />
                <CardActions sx={{ justifyContent: "flex-end", px: 2 }}>
                  <Button
                    size="small"
                    startIcon={<EditIcon />}
                    onClick={() => openEditDialog(lot)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="small"
                    color="error"
                    startIcon={<DeleteIcon />}
                    onClick={() => setDeleteTarget(lot)}
                  >
                    Delete
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <ParkingLotFormDialog
        key={dialogKey}
        open={dialogOpen}
        mode={dialogMode}
        initialLot={selectedLot}
        submitting={submitting}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Parking Lot"
        message={`Are you sure you want to delete "${deleteTarget?.location ?? ""}"? Occupied parking lots cannot be deleted.`}
        confirmLabel="Delete"
        confirmColor="error"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Stack>
  );
}
