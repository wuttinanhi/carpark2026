import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import DirectionsCarIcon from "@mui/icons-material/DirectionsCar";
import EditIcon from "@mui/icons-material/Edit";
import LibraryAddIcon from "@mui/icons-material/LibraryAdd";
import LocalParkingIcon from "@mui/icons-material/LocalParking";
import PersonIcon from "@mui/icons-material/Person";
import RefreshIcon from "@mui/icons-material/Refresh";
import TableRowsIcon from "@mui/icons-material/TableRows";
import ViewModuleIcon from "@mui/icons-material/ViewModule";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActions from "@mui/material/CardActions";
import CardContent from "@mui/material/CardContent";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useCallback, useEffect, useState } from "react";
import {
  extractApiErrorMessage,
  type CreateParkingLotDto,
  type ParkingLotDetail,
  type UpdateParkingLotDto,
} from "@carpark/shared";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { BulkCreateParkingLotsDialog } from "../components/parking-lots/BulkCreateParkingLotsDialog";
import { ParkingLotFormDialog } from "../components/parking-lots/ParkingLotFormDialog";
import { ParkingLotsTable } from "../components/parking-lots/ParkingLotsTable";
import { useNotification } from "../contexts/NotificationContext";
import { useServices } from "../contexts/ServiceContext";
import { DialogMode } from "../enums/dialog-mode.enum";
import { ParkingLotViewMode } from "../enums/parking-lot-view-mode.enum";
import {
  runBulkDelete,
  toggleAllVisibleIds,
  toggleIdInSelection,
} from "../utils/bulk-delete";

/**
 * Administrator view for managing parking lots in card or table layouts with bulk actions.
 */
export function ParkingLotsPage() {
  const { services } = useServices();
  const { showSuccess, showError } = useNotification();

  const [lots, setLots] = useState<ParkingLotDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);
  const [viewMode, setViewMode] = useState<ParkingLotViewMode>(
    ParkingLotViewMode.CARDS,
  );
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<DialogMode>(DialogMode.CREATE);
  const [dialogKey, setDialogKey] = useState(0);
  const [selectedLot, setSelectedLot] = useState<ParkingLotDetail | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [bulkDialogKey, setBulkDialogKey] = useState(0);
  const [bulkSubmitting, setBulkSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ParkingLotDetail | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);

  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const reloadLots = useCallback(() => {
    setLoading(true);
    setRefreshTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    services.parkingLots
      .adminList()
      .then((response) => {
        if (active) {
          setLots(response);
          const validIds = new Set(response.map((lot) => lot.id));
          setSelectedIds((prev) => prev.filter((id) => validIds.has(id)));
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

  function openBulkCreateDialog() {
    setBulkDialogKey((prev) => prev + 1);
    setBulkDialogOpen(true);
  }

  function handleToggleSelect(lotId: number) {
    setSelectedIds((prev) => toggleIdInSelection(prev, lotId));
  }

  function handleToggleSelectAll() {
    setSelectedIds((prev) =>
      toggleAllVisibleIds(
        prev,
        lots.map((lot) => lot.id),
      ),
    );
  }

  async function handleBulkCreateSubmit(dtos: CreateParkingLotDto[]) {
    setBulkSubmitting(true);
    let createdCount = 0;
    try {
      for (const dto of dtos) {
        await services.parkingLots.adminCreate(dto);
        createdCount += 1;
      }
      showSuccess(`Created ${createdCount} parking lots.`);
      setBulkDialogOpen(false);
      reloadLots();
    } catch (error) {
      const detail = extractApiErrorMessage(
        error,
        "Failed to bulk create parking lots.",
      );
      showError(
        createdCount > 0
          ? `Created ${createdCount} of ${dtos.length} lots before error: ${detail}`
          : detail,
      );
      if (createdCount > 0) {
        reloadLots();
      }
    } finally {
      setBulkSubmitting(false);
    }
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
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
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

  async function handleConfirmBulkDelete() {
    if (selectedIds.length === 0) {
      return;
    }
    setBulkDeleting(true);
    const result = await runBulkDelete(
      selectedIds,
      (id) => services.parkingLots.adminRemove(id),
      "Failed to delete parking lot.",
    );
    setBulkDeleting(false);
    setBulkDeleteOpen(false);

    if (result.deletedIds.length > 0) {
      showSuccess(`Deleted ${result.deletedIds.length} parking lot(s).`);
    }
    if (result.failedIds.length > 0) {
      showError(
        `Failed to delete ${result.failedIds.length} lot(s): ${result.lastErrorMessage ?? "Unknown error"}`,
      );
    }
    setSelectedIds(result.failedIds);
    reloadLots();
  }

  const availableCount = lots.filter((lot) => lot.available).length;
  const openCount = lots.filter((lot) => lot.open_status).length;
  const allSelected =
    lots.length > 0 && lots.every((lot) => selectedIds.includes(lot.id));
  const someSelected = selectedIds.length > 0 && !allSelected;

  return (
    <Stack spacing={2.5}>
      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={2}
        sx={{
          alignItems: { xs: "flex-start", md: "center" },
          justifyContent: "space-between",
        }}
      >
        <Box>
          <Typography variant="h5">Parking Lots</Typography>
          <Typography variant="body2" color="text.secondary">
            {lots.length} total, {openCount} open, {availableCount} available
          </Typography>
        </Box>
        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          sx={{ flexWrap: "wrap", alignItems: "center" }}
        >
          <ToggleButtonGroup
            size="small"
            exclusive
            value={viewMode}
            onChange={(_, nextMode: ParkingLotViewMode | null) => {
              if (nextMode !== null) {
                setViewMode(nextMode);
              }
            }}
            aria-label="Parking lot view mode"
          >
            <ToggleButton
              value={ParkingLotViewMode.CARDS}
              aria-label="Card view"
            >
              <Tooltip title="Card view">
                <ViewModuleIcon fontSize="small" />
              </Tooltip>
            </ToggleButton>
            <ToggleButton
              value={ParkingLotViewMode.TABLE}
              aria-label="Table view"
            >
              <Tooltip title="Table view">
                <TableRowsIcon fontSize="small" />
              </Tooltip>
            </ToggleButton>
          </ToggleButtonGroup>

          {selectedIds.length > 0 && (
            <Button
              variant="outlined"
              color="error"
              startIcon={<DeleteIcon />}
              onClick={() => setBulkDeleteOpen(true)}
            >
              Delete Selected ({selectedIds.length})
            </Button>
          )}
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={reloadLots}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            variant="outlined"
            startIcon={<LibraryAddIcon />}
            onClick={openBulkCreateDialog}
          >
            Bulk Create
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
      ) : viewMode === ParkingLotViewMode.TABLE ? (
        <ParkingLotsTable
          lots={lots}
          selectedIds={selectedIds}
          onToggleSelect={handleToggleSelect}
          onToggleSelectAll={handleToggleSelectAll}
          onEdit={openEditDialog}
          onDelete={setDeleteTarget}
        />
      ) : (
        <Stack spacing={1.5}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <FormControlLabel
              control={
                <Checkbox
                  size="small"
                  checked={allSelected}
                  indeterminate={someSelected}
                  onChange={handleToggleSelectAll}
                />
              }
              label={
                selectedIds.length > 0
                  ? `${selectedIds.length} of ${lots.length} selected`
                  : "Select all"
              }
            />
          </Box>
          <Grid container spacing={1.5}>
            {lots.map((lot) => {
              const isSelected = selectedIds.includes(lot.id);
              return (
                <Grid key={lot.id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                  <Card
                    variant="outlined"
                    sx={{
                      height: "100%",
                      display: "flex",
                      flexDirection: "column",
                      borderColor: isSelected ? "primary.main" : "divider",
                    }}
                  >
                    <CardContent sx={{ flex: 1, p: 1.5, "&:last-child": { pb: 1.5 } }}>
                      <Stack
                        direction="row"
                        spacing={0.5}
                        sx={{
                          justifyContent: "space-between",
                          alignItems: "center",
                          mb: 1,
                        }}
                      >
                        <Stack
                          direction="row"
                          spacing={0.5}
                          sx={{ alignItems: "center", minWidth: 0 }}
                        >
                          <Checkbox
                            size="small"
                            checked={isSelected}
                            onChange={() => handleToggleSelect(lot.id)}
                            sx={{ p: 0.5 }}
                            slotProps={{
                              input: { "aria-label": `Select ${lot.location}` },
                            }}
                          />
                          <Typography variant="subtitle1" sx={{ fontWeight: 600 }} noWrap>
                            {lot.location}
                          </Typography>
                        </Stack>
                        <Typography variant="caption" color="text.secondary">
                          #{lot.id}
                        </Typography>
                      </Stack>

                      <Stack direction="row" spacing={0.75} sx={{ mb: 1.25 }}>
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
                            p: 1,
                            borderRadius: 1,
                            bgcolor: "background.default",
                            border: "1px solid",
                            borderColor: "divider",
                          }}
                        >
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: "block", mb: 0.5, fontWeight: 600 }}
                          >
                            Active Occupant
                          </Typography>
                          {lot.car && (
                            <Stack
                              direction="row"
                              spacing={0.75}
                              sx={{ alignItems: "center", mb: 0.25 }}
                            >
                              <DirectionsCarIcon fontSize="small" color="action" />
                              <Typography variant="body2" noWrap>
                                {lot.car.license_plate} ({lot.car.car_type})
                              </Typography>
                            </Stack>
                          )}
                          {lot.user && (
                            <Stack
                              direction="row"
                              spacing={0.75}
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
                            ? "Ready for reservations."
                            : "Closed to new reservations."}
                        </Typography>
                      )}
                    </CardContent>
                    <Divider />
                    <CardActions sx={{ justifyContent: "flex-end", px: 1.25, py: 0.5 }}>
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
              );
            })}
          </Grid>
        </Stack>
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

      <BulkCreateParkingLotsDialog
        key={bulkDialogKey}
        open={bulkDialogOpen}
        submitting={bulkSubmitting}
        onClose={() => setBulkDialogOpen(false)}
        onSubmit={handleBulkCreateSubmit}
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

      <ConfirmDialog
        open={bulkDeleteOpen}
        title="Delete Selected Parking Lots"
        message={`Delete ${selectedIds.length} selected parking lot(s)? Occupied parking lots will be skipped.`}
        confirmLabel="Delete Selected"
        confirmColor="error"
        loading={bulkDeleting}
        onConfirm={handleConfirmBulkDelete}
        onCancel={() => setBulkDeleteOpen(false)}
      />
    </Stack>
  );
}
