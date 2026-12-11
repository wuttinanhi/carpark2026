import EditIcon from "@mui/icons-material/Edit";
import LockResetIcon from "@mui/icons-material/LockReset";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  extractApiErrorMessage,
  SortDirection,
  UserRole,
  type UpdateUserDto,
  type UserFull,
} from "@carpark/shared";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import {
  PaginatedTable,
  type PaginatedTableColumn,
} from "../components/common/PaginatedTable";
import { UserEditDialog } from "../components/users/UserEditDialog";
import { UserPasswordDialog } from "../components/users/UserPasswordDialog";
import { useAdminAuth } from "../contexts/AdminAuthContext";
import { useNotification } from "../contexts/NotificationContext";
import { useServices } from "../contexts/ServiceContext";
import { useDebouncedValue } from "../hooks/use-debounced-value";
import { runBulkDelete } from "../utils/bulk-delete";

const DEFAULT_PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

/**
 * Administrator user directory with paginated search, profile editing, and password resets.
 */
export function UsersPage() {
  const { user: currentUser } = useAdminAuth();
  const { services } = useServices();
  const { showSuccess, showError } = useNotification();

  const [users, setUsers] = useState<UserFull[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(DEFAULT_PAGE_SIZE);
  const [orderBy, setOrderBy] = useState("id");
  const [sortBy, setSortBy] = useState<SortDirection>(SortDirection.ASC);
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  const [editTarget, setEditTarget] = useState<UserFull | null>(null);
  const [editKey, setEditKey] = useState(0);
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordTarget, setPasswordTarget] = useState<UserFull | null>(null);
  const [passwordKey, setPasswordKey] = useState(0);
  const [savingPassword, setSavingPassword] = useState(false);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const reloadUsers = useCallback(() => {
    setLoading(true);
    setRefreshTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    services.users
      .adminSearch({
        page,
        limit: rowsPerPage,
        order_by: orderBy,
        sort_by: sortBy,
        search: debouncedSearch.trim() || undefined,
      })
      .then((result) => {
        if (active) {
          setUsers(result.data);
          setTotalItems(result.total_items);
        }
      })
      .catch((error) => {
        if (active) {
          showError(extractApiErrorMessage(error, "Failed to load users."));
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

  const openEditDialog = useCallback((user: UserFull) => {
    setEditTarget(user);
    setEditKey((prev) => prev + 1);
  }, []);

  const openPasswordDialog = useCallback((user: UserFull) => {
    setPasswordTarget(user);
    setPasswordKey((prev) => prev + 1);
  }, []);

  async function handleUpdateProfile(userId: number, dto: UpdateUserDto) {
    setSavingProfile(true);
    try {
      await services.users.adminUpdate(userId, dto);
      showSuccess("User profile updated.");
      setEditTarget(null);
      reloadUsers();
    } catch (error) {
      showError(extractApiErrorMessage(error, "Failed to update user."));
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(userId: number, newPassword: string) {
    setSavingPassword(true);
    try {
      await services.auth.adminChangePassword({
        user_id: userId,
        new_password: newPassword,
      });
      showSuccess("User password updated.");
      setPasswordTarget(null);
    } catch (error) {
      showError(
        extractApiErrorMessage(error, "Failed to reset user password."),
      );
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleConfirmBulkDelete() {
    if (selectedIds.length === 0) {
      return;
    }
    setBulkDeleting(true);
    const result = await runBulkDelete(
      selectedIds,
      (id) => services.users.adminRemove(id),
      "Failed to delete user.",
    );
    setBulkDeleting(false);
    setBulkDeleteOpen(false);

    if (result.deletedIds.length > 0) {
      showSuccess(`Deleted ${result.deletedIds.length} user(s).`);
    }
    if (result.failedIds.length > 0) {
      showError(
        `Failed to delete ${result.failedIds.length} user(s): ${result.lastErrorMessage ?? "Unknown error"}`,
      );
    }
    setSelectedIds(result.failedIds);
    reloadUsers();
  }

  const columns = useMemo<PaginatedTableColumn<UserFull>[]>(
    () => [
      {
        id: "id",
        label: "ID",
        sortField: "id",
        render: (user) => user.id,
      },
      {
        id: "username",
        label: "Username",
        sortField: "username",
        render: (user) => (
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {user.username}
          </Typography>
        ),
      },
      {
        id: "name",
        label: "Name",
        sortField: "firstname",
        render: (user) => `${user.firstname} ${user.lastname}`,
      },
      {
        id: "email",
        label: "Email",
        sortField: "email",
        render: (user) => user.email,
      },
      {
        id: "phone_number",
        label: "Phone",
        render: (user) => user.phone_number,
      },
      {
        id: "role",
        label: "Role",
        sortField: "role",
        render: (user) => (
          <Chip
            size="small"
            label={user.role}
            color={user.role === UserRole.ADMIN ? "primary" : "default"}
            variant={user.role === UserRole.ADMIN ? "filled" : "outlined"}
          />
        ),
      },
      {
        id: "actions",
        label: "Actions",
        align: "right",
        render: (user) => (
          <Stack
            direction="row"
            spacing={0.5}
            sx={{ justifyContent: "flex-end" }}
          >
            <Tooltip title="Edit profile">
              <IconButton
                size="small"
                aria-label={`Edit ${user.username}`}
                onClick={() => openEditDialog(user)}
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Reset password">
              <IconButton
                size="small"
                color="secondary"
                aria-label={`Reset password for ${user.username}`}
                onClick={() => openPasswordDialog(user)}
              >
                <LockResetIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        ),
      },
    ],
    [openEditDialog, openPasswordDialog],
  );

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5">Users</Typography>
        <Typography variant="body2" color="text.secondary">
          Search registered accounts, update profile details, and reset passwords.
        </Typography>
      </Box>

      <PaginatedTable
        columns={columns}
        rows={users}
        getRowKey={(user) => user.id}
        totalItems={totalItems}
        page={page}
        rowsPerPage={rowsPerPage}
        orderBy={orderBy}
        sortBy={sortBy}
        loading={loading}
        search={searchInput}
        searchPlaceholder="Search by username, email, name, or phone..."
        emptyMessage="No users match your search."
        selectedKeys={selectedIds}
        isRowSelectable={(row) => row.id !== currentUser?.id}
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

      <UserEditDialog
        key={editKey}
        open={editTarget !== null}
        user={editTarget}
        submitting={savingProfile}
        onClose={() => setEditTarget(null)}
        onSubmit={handleUpdateProfile}
      />

      <UserPasswordDialog
        key={passwordKey}
        open={passwordTarget !== null}
        user={passwordTarget}
        submitting={savingPassword}
        onClose={() => setPasswordTarget(null)}
        onSubmit={handleChangePassword}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        title="Delete Selected Users"
        message={`Delete ${selectedIds.length} selected user(s) and their associated records? This action cannot be undone.`}
        confirmLabel="Delete Selected"
        confirmColor="error"
        loading={bulkDeleting}
        onConfirm={handleConfirmBulkDelete}
        onCancel={() => setBulkDeleteOpen(false)}
      />
    </Stack>
  );
}
