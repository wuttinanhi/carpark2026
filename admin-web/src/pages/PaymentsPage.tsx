import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import EditIcon from "@mui/icons-material/Edit";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip, { type ChipProps } from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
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
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import {
  PaginatedTable,
  type PaginatedTableColumn,
} from "../components/common/PaginatedTable";
import { InvoiceEditDialog } from "../components/payments/InvoiceEditDialog";
import { useNotification } from "../contexts/NotificationContext";
import { useServices } from "../contexts/ServiceContext";
import { useDebouncedValue } from "../hooks/use-debounced-value";
import { runBulkDelete } from "../utils/bulk-delete";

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
  const [searchParams, setSearchParams] = useSearchParams();
  const invoiceUuidParam = (searchParams.get("invoice_uuid") ?? "").trim();

  const [rows, setRows] = useState<InvoiceWithUser[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(DEFAULT_PAGE_SIZE);
  const [orderBy, setOrderBy] = useState("id");
  const [sortBy, setSortBy] = useState<SortDirection>(SortDirection.DESC);
  const [syncedUrlUuid, setSyncedUrlUuid] = useState(invoiceUuidParam);
  const [searchInput, setSearchInput] = useState(invoiceUuidParam);
  const debouncedSearch = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  const [editTarget, setEditTarget] = useState<Invoice | null>(null);
  const [editKey, setEditKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [markingPaidId, setMarkingPaidId] = useState<number | null>(null);
  const [openingLinkId, setOpeningLinkId] = useState<number | null>(null);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  if (invoiceUuidParam !== syncedUrlUuid) {
    setSyncedUrlUuid(invoiceUuidParam);
    setSearchInput(invoiceUuidParam);
    setSelectedIds([]);
    setPage(1);
    setLoading(true);
  }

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

  const handleSetPaid = useCallback(
    async (invoice: Invoice) => {
      setMarkingPaidId(invoice.id);
      try {
        await services.payments.adminUpdateInvoice(invoice.id, {
          charge_amount: invoice.charge_amount,
          status: InvoiceStatus.PAID,
          description: invoice.description,
        });
        showSuccess(`Invoice #${invoice.id} marked as PAID.`);
        reloadInvoices();
      } catch (error) {
        showError(
          extractApiErrorMessage(error, "Failed to mark invoice as paid."),
        );
      } finally {
        setMarkingPaidId(null);
      }
    },
    [services, showSuccess, showError, reloadInvoices],
  );

  const handleOpenPaymentLink = useCallback(
    async (invoice: Invoice) => {
      setOpeningLinkId(invoice.id);
      // Open a new browser tab synchronously during the click handler (no popup features)
      // so popup blockers do not block opening Stripe Checkout after the async API call.
      const paymentTab = window.open("about:blank", "_blank");
      if (paymentTab) {
        paymentTab.document.title = "Opening Stripe Checkout...";
      }
      try {
        const result = await services.payments.adminCreatePaymentLink(
          invoice.id,
          window.location.href,
        );
        if (paymentTab && !paymentTab.closed) {
          paymentTab.opener = null;
          paymentTab.location.replace(result.url);
        } else {
          window.open(result.url, "_blank", "noopener,noreferrer");
        }
      } catch (error) {
        if (paymentTab && !paymentTab.closed) {
          paymentTab.close();
        }
        showError(
          extractApiErrorMessage(error, "Failed to create Stripe payment link."),
        );
      } finally {
        setOpeningLinkId(null);
      }
    },
    [services, showError],
  );

  async function handleConfirmBulkDelete() {
    if (selectedIds.length === 0) {
      return;
    }
    setBulkDeleting(true);
    const result = await runBulkDelete(
      selectedIds,
      (id) => services.payments.adminRemoveInvoice(id),
      "Failed to delete invoice.",
    );
    setBulkDeleting(false);
    setBulkDeleteOpen(false);

    if (result.deletedIds.length > 0) {
      showSuccess(`Deleted ${result.deletedIds.length} invoice(s).`);
    }
    if (result.failedIds.length > 0) {
      showError(
        `Failed to delete ${result.failedIds.length} invoice(s): ${result.lastErrorMessage ?? "Unknown error"}`,
      );
    }
    setSelectedIds(result.failedIds);
    reloadInvoices();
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
        render: (row) => {
          const { invoice } = row;
          const isUnpaid = invoice.status === InvoiceStatus.UNPAID;
          const isPaid = invoice.status === InvoiceStatus.PAID;
          const isMarkingThis = markingPaidId === invoice.id;
          const isOpeningThis = openingLinkId === invoice.id;

          return (
            <Stack
              direction="row"
              spacing={0.75}
              sx={{ justifyContent: "flex-end", flexWrap: "nowrap" }}
            >
              <Button
                size="small"
                variant="outlined"
                color="success"
                disabled={isPaid || isMarkingThis}
                startIcon={
                  isMarkingThis ? (
                    <CircularProgress size={14} color="inherit" />
                  ) : (
                    <CheckCircleOutlinedIcon fontSize="small" />
                  )
                }
                onClick={() => void handleSetPaid(invoice)}
                sx={{ whiteSpace: "nowrap" }}
              >
                Set Paid
              </Button>
              <Button
                size="small"
                variant="outlined"
                color="primary"
                disabled={!isUnpaid || isOpeningThis}
                startIcon={
                  isOpeningThis ? (
                    <CircularProgress size={14} color="inherit" />
                  ) : (
                    <OpenInNewIcon fontSize="small" />
                  )
                }
                onClick={() => void handleOpenPaymentLink(invoice)}
                sx={{ whiteSpace: "nowrap" }}
              >
                Open Payment Link
              </Button>
              <Button
                size="small"
                variant="outlined"
                startIcon={<EditIcon fontSize="small" />}
                onClick={() => openEditDialog(invoice)}
                sx={{ whiteSpace: "nowrap" }}
              >
                Edit
              </Button>
            </Stack>
          );
        },
      },
    ],
    [
      openEditDialog,
      handleSetPaid,
      handleOpenPaymentLink,
      markingPaidId,
      openingLinkId,
    ],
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
          if (searchParams.has("invoice_uuid")) {
            const nextParams = new URLSearchParams(searchParams);
            nextParams.delete("invoice_uuid");
            setSyncedUrlUuid("");
            setSearchParams(nextParams, { replace: true });
          }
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

      <ConfirmDialog
        open={bulkDeleteOpen}
        title="Delete Selected Invoices"
        message={`Delete ${selectedIds.length} selected invoice(s)? This action cannot be undone.`}
        confirmLabel="Delete Selected"
        confirmColor="error"
        loading={bulkDeleting}
        onConfirm={handleConfirmBulkDelete}
        onCancel={() => setBulkDeleteOpen(false)}
      />
    </Stack>
  );
}
