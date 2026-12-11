import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import StopCircleIcon from "@mui/icons-material/StopCircle";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
  extractApiErrorMessage,
  formatBangkokDateTime,
  formatThb,
  SortDirection,
  type ReservationRecord,
} from "@carpark/shared";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import {
  PaginatedTable,
  type PaginatedTableColumn,
} from "../components/common/PaginatedTable";
import { useNotification } from "../contexts/NotificationContext";
import { useServices } from "../contexts/ServiceContext";
import { useDebouncedValue } from "../hooks/use-debounced-value";
import { runBulkDelete } from "../utils/bulk-delete";

const DEFAULT_PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

/**
 * Administrator reservation monitoring page with search, sorting, and active reservation termination.
 */
export function ReservationsPage() {
  const { services } = useServices();
  const { showSuccess, showError } = useNotification();
  const navigate = useNavigate();

  const [records, setRecords] = useState<ReservationRecord[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(DEFAULT_PAGE_SIZE);
  const [orderBy, setOrderBy] = useState("id");
  const [sortBy, setSortBy] = useState<SortDirection>(SortDirection.DESC);
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  const [endTarget, setEndTarget] = useState<ReservationRecord | null>(null);
  const [ending, setEnding] = useState(false);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const reloadReservations = useCallback(() => {
    setLoading(true);
    setRefreshTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    services.reservations
      .adminList({
        page,
        limit: rowsPerPage,
        order_by: orderBy,
        sort_by: sortBy,
        search: debouncedSearch.trim() || undefined,
      })
      .then((result) => {
        if (active) {
          setRecords(result.data);
          setTotalItems(result.total_items);
        }
      })
      .catch((error) => {
        if (active) {
          showError(
            extractApiErrorMessage(error, "Failed to load reservations."),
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

  async function handleConfirmEnd() {
    if (!endTarget) {
      return;
    }
    setEnding(true);
    try {
      const response = await services.reservations.adminEnd(
        endTarget.reservation.id,
      );
      showSuccess(
        `Reservation #${endTarget.reservation.id} ended. Invoice created: ${formatThb(response.invoice.charge_amount)}.`,
      );
      setEndTarget(null);
      reloadReservations();
    } catch (error) {
      showError(
        extractApiErrorMessage(error, "Failed to end reservation."),
      );
    } finally {
      setEnding(false);
    }
  }

  async function handleConfirmBulkDelete() {
    if (selectedIds.length === 0) {
      return;
    }
    setBulkDeleting(true);
    const result = await runBulkDelete(
      selectedIds,
      (id) => services.reservations.adminRemove(id),
      "Failed to delete reservation.",
    );
    setBulkDeleting(false);
    setBulkDeleteOpen(false);

    if (result.deletedIds.length > 0) {
      showSuccess(`Deleted ${result.deletedIds.length} reservation(s).`);
    }
    if (result.failedIds.length > 0) {
      showError(
        `Failed to delete ${result.failedIds.length} reservation(s): ${result.lastErrorMessage ?? "Unknown error"}`,
      );
    }
    setSelectedIds(result.failedIds);
    reloadReservations();
  }

  const columns = useMemo<PaginatedTableColumn<ReservationRecord>[]>(
    () => [
      {
        id: "id",
        label: "ID",
        sortField: "id",
        render: (row) => row.reservation.id,
      },
      {
        id: "user",
        label: "User",
        sortField: "username",
        render: (row) =>
          row.user ? (
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {row.user.username}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {row.user.email}
              </Typography>
            </Box>
          ) : (
            `User #${row.reservation.user_id}`
          ),
      },
      {
        id: "car",
        label: "Car",
        sortField: "license_plate",
        render: (row) =>
          row.car ? (
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {row.car.license_plate}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {row.car.car_type}
              </Typography>
            </Box>
          ) : row.reservation.car_id !== null ? (
            `Car #${row.reservation.car_id}`
          ) : (
            "-"
          ),
      },
      {
        id: "parking_lot",
        label: "Parking Lot",
        sortField: "location",
        render: (row) =>
          row.parking_lot
            ? row.parking_lot.location
            : row.reservation.parking_lot_id !== null
              ? `Lot #${row.reservation.parking_lot_id}`
              : "-",
      },
      {
        id: "start_time",
        label: "Start Time",
        sortField: "start_time",
        render: (row) => formatBangkokDateTime(row.reservation.start_time),
      },
      {
        id: "end_time",
        label: "End Time",
        sortField: "end_time",
        render: (row) =>
          row.reservation.end_time ? (
            formatBangkokDateTime(row.reservation.end_time)
          ) : (
            <Chip
              size="small"
              label="Active"
              color="warning"
              variant="outlined"
            />
          ),
      },
      {
        id: "status",
        label: "Status",
        render: (row) => {
          const isActive = row.reservation.end_time === null;
          return (
            <Chip
              size="small"
              label={isActive ? "Active" : "Completed"}
              color={isActive ? "warning" : "success"}
            />
          );
        },
      },
      {
        id: "actions",
        label: "Actions",
        align: "right",
        render: (row) => {
          const isActive = row.reservation.end_time === null;
          const invoiceUuid = row.invoice_uuid;
          return (
            <Stack
              direction="row"
              spacing={0.75}
              sx={{ justifyContent: "flex-end", flexWrap: "nowrap" }}
            >
              <Button
                size="small"
                variant="outlined"
                color="primary"
                startIcon={<ReceiptLongIcon fontSize="small" />}
                disabled={!invoiceUuid}
                onClick={() => {
                  if (invoiceUuid) {
                    navigate(
                      `/dashboard/payments?invoice_uuid=${encodeURIComponent(invoiceUuid)}`,
                    );
                  }
                }}
                sx={{ whiteSpace: "nowrap" }}
              >
                Go to Payment
              </Button>
              <Button
                size="small"
                variant="outlined"
                color="warning"
                startIcon={<StopCircleIcon fontSize="small" />}
                disabled={!isActive}
                onClick={() => setEndTarget(row)}
                sx={{ whiteSpace: "nowrap" }}
              >
                End
              </Button>
            </Stack>
          );
        },
      },
    ],
    [navigate],
  );

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5">Reservations</Typography>
        <Typography variant="body2" color="text.secondary">
          Monitor active and completed parking sessions and end active
          reservations when needed.
        </Typography>
      </Box>

      <PaginatedTable
        columns={columns}
        rows={records}
        getRowKey={(row) => row.reservation.id}
        totalItems={totalItems}
        page={page}
        rowsPerPage={rowsPerPage}
        orderBy={orderBy}
        sortBy={sortBy}
        loading={loading}
        search={searchInput}
        searchPlaceholder="Search by user, license plate, or parking lot..."
        emptyMessage="No reservations match your search."
        selectedKeys={selectedIds}
        onSelectionChange={setSelectedIds}
        onBulkDelete={() => setBulkDeleteOpen(true)}
        onPageChange={(nextPage) => {
          setLoading(true);
          setSelectedIds([]);
          setPage(nextPage);
        }}
        onRowsPerPageChange={(nextLimit) => {
          setLoading(true);
          setSelectedIds([]);
          setRowsPerPage(nextLimit);
          setPage(1);
        }}
        onSortChange={(nextOrderBy, nextSortBy) => {
          setLoading(true);
          setSelectedIds([]);
          setOrderBy(nextOrderBy);
          setSortBy(nextSortBy);
          setPage(1);
        }}
        onSearchChange={(nextSearch) => {
          setLoading(true);
          setSelectedIds([]);
          setSearchInput(nextSearch);
          setPage(1);
        }}
      />

      <ConfirmDialog
        open={endTarget !== null}
        title="End Reservation"
        message={`End reservation #${endTarget?.reservation.id ?? ""} for ${endTarget?.car?.license_plate ?? "this vehicle"} and generate an invoice?`}
        confirmLabel="End Reservation"
        confirmColor="warning"
        loading={ending}
        onConfirm={handleConfirmEnd}
        onCancel={() => setEndTarget(null)}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        title="Delete Selected Reservations"
        message={`Delete ${selectedIds.length} selected reservation(s) and their linked invoices? This action cannot be undone.`}
        confirmLabel="Delete Selected"
        confirmColor="error"
        loading={bulkDeleting}
        onConfirm={handleConfirmBulkDelete}
        onCancel={() => setBulkDeleteOpen(false)}
      />
    </Stack>
  );
}
