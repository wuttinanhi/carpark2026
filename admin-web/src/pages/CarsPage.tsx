import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  extractApiErrorMessage,
  SortDirection,
  type AdminCreateCarDto,
  type AdminUpdateCarDto,
  type Car,
} from "@carpark/shared";
import { CarFormDialog } from "../components/cars/CarFormDialog";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import {
  PaginatedTable,
  type PaginatedTableColumn,
} from "../components/common/PaginatedTable";
import { useNotification } from "../contexts/NotificationContext";
import { useServices } from "../contexts/ServiceContext";
import { DialogMode } from "../enums/dialog-mode.enum";
import { useDebouncedValue } from "../hooks/use-debounced-value";

const DEFAULT_PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

/**
 * Administrator vehicle management page with paginated search and CRUD dialogs.
 */
export function CarsPage() {
  const { services } = useServices();
  const { showSuccess, showError } = useNotification();

  const [cars, setCars] = useState<Car[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(DEFAULT_PAGE_SIZE);
  const [orderBy, setOrderBy] = useState("id");
  const [sortBy, setSortBy] = useState<SortDirection>(SortDirection.ASC);
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<DialogMode>(DialogMode.CREATE);
  const [dialogKey, setDialogKey] = useState(0);
  const [selectedCar, setSelectedCar] = useState<Car | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Car | null>(null);
  const [deleting, setDeleting] = useState(false);

  const reloadCars = useCallback(() => {
    setLoading(true);
    setRefreshTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    services.cars
      .adminList({
        page,
        limit: rowsPerPage,
        order_by: orderBy,
        sort_by: sortBy,
        search: debouncedSearch.trim() || undefined,
      })
      .then((result) => {
        if (active) {
          setCars(result.data);
          setTotalItems(result.total_items);
        }
      })
      .catch((error) => {
        if (active) {
          showError(extractApiErrorMessage(error, "Failed to load vehicles."));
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
  }, [
    services,
    page,
    rowsPerPage,
    orderBy,
    sortBy,
    debouncedSearch,
    showError,
    refreshTick,
  ]);

  function openCreateDialog() {
    setDialogMode(DialogMode.CREATE);
    setSelectedCar(null);
    setDialogKey((prev) => prev + 1);
    setDialogOpen(true);
  }

  const openEditDialog = useCallback((car: Car) => {
    setDialogMode(DialogMode.UPDATE);
    setSelectedCar(car);
    setDialogKey((prev) => prev + 1);
    setDialogOpen(true);
  }, []);

  async function handleFormSubmit(dto: AdminCreateCarDto | AdminUpdateCarDto) {
    setSubmitting(true);
    try {
      if (dialogMode === DialogMode.CREATE) {
        await services.cars.adminCreate(dto);
        showSuccess("Vehicle created.");
      } else if (selectedCar) {
        await services.cars.adminUpdate(selectedCar.id, dto);
        showSuccess("Vehicle updated.");
      }
      setDialogOpen(false);
      reloadCars();
    } catch (error) {
      showError(extractApiErrorMessage(error, "Failed to save vehicle."));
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
      await services.cars.adminRemove(deleteTarget.id);
      showSuccess(`Vehicle "${deleteTarget.license_plate}" deleted.`);
      setDeleteTarget(null);
      reloadCars();
    } catch (error) {
      showError(extractApiErrorMessage(error, "Failed to delete vehicle."));
    } finally {
      setDeleting(false);
    }
  }

  const columns = useMemo<PaginatedTableColumn<Car>[]>(
    () => [
      {
        id: "id",
        label: "ID",
        sortField: "id",
        render: (car) => car.id,
      },
      {
        id: "license_plate",
        label: "License Plate",
        sortField: "license_plate",
        render: (car) => (
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {car.license_plate}
          </Typography>
        ),
      },
      {
        id: "car_type",
        label: "Car Type",
        sortField: "car_type",
        render: (car) => car.car_type,
      },
      {
        id: "owner",
        label: "Owner",
        render: (car) =>
          car.owner ? (
            <Box>
              <Typography variant="body2">
                {car.owner.firstname} {car.owner.lastname}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                #{car.owner_id} - {car.owner.email}
              </Typography>
            </Box>
          ) : (
            `User #${car.owner_id}`
          ),
      },
      {
        id: "actions",
        label: "Actions",
        align: "right",
        render: (car) => (
          <Stack
            direction="row"
            spacing={0.5}
            sx={{ justifyContent: "flex-end" }}
          >
            <Tooltip title="Edit vehicle">
              <IconButton
                size="small"
                aria-label={`Edit ${car.license_plate}`}
                onClick={() => openEditDialog(car)}
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Delete vehicle">
              <IconButton
                size="small"
                color="error"
                aria-label={`Delete ${car.license_plate}`}
                onClick={() => setDeleteTarget(car)}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        ),
      },
    ],
    [openEditDialog],
  );

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5">Cars</Typography>
        <Typography variant="body2" color="text.secondary">
          Manage registered vehicles and owner assignments across all accounts.
        </Typography>
      </Box>

      <PaginatedTable
        columns={columns}
        rows={cars}
        getRowKey={(car) => car.id}
        totalItems={totalItems}
        page={page}
        rowsPerPage={rowsPerPage}
        orderBy={orderBy}
        sortBy={sortBy}
        loading={loading}
        search={searchInput}
        searchPlaceholder="Search by license plate, type, or owner..."
        emptyMessage="No vehicles match your search."
        toolbarActions={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={openCreateDialog}
          >
            Add Car
          </Button>
        }
        onPageChange={(nextPage) => {
          setLoading(true);
          setPage(nextPage);
        }}
        onRowsPerPageChange={(nextLimit) => {
          setLoading(true);
          setRowsPerPage(nextLimit);
          setPage(1);
        }}
        onSortChange={(nextOrderBy, nextSortBy) => {
          setLoading(true);
          setOrderBy(nextOrderBy);
          setSortBy(nextSortBy);
          setPage(1);
        }}
        onSearchChange={(nextSearch) => {
          setLoading(true);
          setSearchInput(nextSearch);
          setPage(1);
        }}
      />

      <CarFormDialog
        key={dialogKey}
        open={dialogOpen}
        mode={dialogMode}
        initialCar={selectedCar}
        submitting={submitting}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Vehicle"
        message={`Delete vehicle "${deleteTarget?.license_plate ?? ""}"? This action cannot be undone.`}
        confirmLabel="Delete"
        confirmColor="error"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Stack>
  );
}
