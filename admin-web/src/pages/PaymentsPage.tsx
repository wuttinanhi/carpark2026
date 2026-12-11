import EditIcon from "@mui/icons-material/Edit";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip, { type ChipProps } from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  extractApiErrorMessage,
  formatBangkokDateTime,
  formatThb,
  InvoiceStatus,
  SortDirection,
  type AdminUpdateInvoiceDto,
  type Invoice,
  type InvoiceWithUser,
} from "@carpark/shared";
import {
  PaginatedTable,
  type PaginatedTableColumn,
} from "../components/common/PaginatedTable";
import { InvoiceEditDialog } from "../components/payments/InvoiceEditDialog";
import { useNotification } from "../contexts/NotificationContext";
import { useServices } from "../contexts/ServiceContext";
import { useDebouncedValue } from "../hooks/use-debounced-value";

const DEFAULT_PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

const INVOICE_STATUS_COLOR: Record<InvoiceStatus, ChipProps["color"]> = {
  [InvoiceStatus.UNPAID]: "warning",
  [InvoiceStatus.PAID]: "success",
  [InvoiceStatus.CANCELED]: "default",
  [InvoiceStatus.REFUNDED]: "info",
};

/**
 * Administrator invoices and payments management page with search, sorting, and edit dialog.
 */
export function PaymentsPage() {
  const { services } = useServices();
  const { showSuccess, showError } = useNotification();

  const [rows, setRows] = useState<InvoiceWithUser[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(DEFAULT_PAGE_SIZE);
  const [orderBy, setOrderBy] = useState("id");
  const [sortBy, setSortBy] = useState<SortDirection>(SortDirection.DESC);
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  const [editTarget, setEditTarget] = useState<Invoice | null>(null);
  const [editKey, setEditKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const reloadInvoices = useCallback(() => {
    setLoading(true);
    setRefreshTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    services.payments
      .adminListInvoices({
        page,
        limit: rowsPerPage,
        order_by: orderBy,
        sort_by: sortBy,
        search: debouncedSearch.trim() || undefined,
      })
      .then((result) => {
        if (active) {
          setRows(result.data);
          setTotalItems(result.total_items);
        }
      })
      .catch((error) => {
        if (active) {
          showError(
            extractApiErrorMessage(error, "Failed to load invoices."),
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

  const openEditDialog = useCallback((invoice: Invoice) => {
    setEditTarget(invoice);
    setEditKey((prev) => prev + 1);
  }, []);

  async function handleUpdateInvoice(
    invoiceId: number,
    dto: AdminUpdateInvoiceDto,
  ) {
    setSubmitting(true);
    try {
      await services.payments.adminUpdateInvoice(invoiceId, dto);
      showSuccess(`Invoice #${invoiceId} updated.`);
      setEditTarget(null);
      reloadInvoices();
    } catch (error) {
      showError(extractApiErrorMessage(error, "Failed to update invoice."));
    } finally {
      setSubmitting(false);
    }
  }

  const columns = useMemo<PaginatedTableColumn<InvoiceWithUser>[]>(
    () => [
      {
        id: "id",
        label: "ID",
        sortField: "id",
        render: (row) => row.invoice.id,
      },
      {
        id: "invoice_uuid",
        label: "Invoice UUID",
        sortField: "invoice_uuid",
        render: (row) => (
          <Typography
            variant="body2"
            sx={{ fontFamily: "monospace", fontSize: "0.8rem" }}
          >
            {row.invoice.invoice_uuid}
          </Typography>
        ),
      },
      {
        id: "reservation_id",
        label: "Reservation ID",
        sortField: "reservation_id",
        render: (row) => `#${row.invoice.reservation_id}`,
      },
      {
        id: "user",
        label: "User",
        sortField: "username",
        render: (row) => (
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {row.user.username}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {row.user.email}
            </Typography>
          </Box>
        ),
      },
      {
        id: "charge_amount",
        label: "Amount",
        sortField: "charge_amount",
        render: (row) => (
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {formatThb(row.invoice.charge_amount)}
          </Typography>
        ),
      },
      {
        id: "status",
        label: "Status",
        sortField: "status",
        render: (row) => (
          <Chip
            size="small"
            label={row.invoice.status}
            color={INVOICE_STATUS_COLOR[row.invoice.status]}
          />
        ),
      },
      {
        id: "create_date",
        label: "Created",
        sortField: "create_date",
        render: (row) => formatBangkokDateTime(row.invoice.create_date),
      },
      {
        id: "description",
        label: "Description",
        sortField: "description",
        render: (row) => row.invoice.description || "-",
      },
      {
        id: "actions",
        label: "Actions",
        align: "right",
        render: (row) => (
          <Button
            size="small"
            variant="outlined"
            startIcon={<EditIcon fontSize="small" />}
            onClick={() => openEditDialog(row.invoice)}
          >
            Edit
          </Button>
        ),
      },
    ],
    [openEditDialog],
  );

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5">Payments & Invoices</Typography>
        <Typography variant="body2" color="text.secondary">
          Review reservation invoices, inspect payment statuses, and adjust
          billing records.
        </Typography>
      </Box>

      <PaginatedTable
        columns={columns}
        rows={rows}
        getRowKey={(row) => row.invoice.id}
        totalItems={totalItems}
        page={page}
        rowsPerPage={rowsPerPage}
        orderBy={orderBy}
        sortBy={sortBy}
        loading={loading}
        search={searchInput}
        searchPlaceholder="Search by UUID, user, status, or description..."
        emptyMessage="No invoices match your search."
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

      <InvoiceEditDialog
        key={editKey}
        open={editTarget !== null}
        invoice={editTarget}
        submitting={submitting}
        onClose={() => setEditTarget(null)}
        onSubmit={handleUpdateInvoice}
      />
    </Stack>
  );
}
