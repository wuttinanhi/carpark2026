import ClearIcon from "@mui/icons-material/Clear";
import SearchIcon from "@mui/icons-material/Search";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import LinearProgress from "@mui/material/LinearProgress";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell, { type TableCellProps } from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import TableSortLabel from "@mui/material/TableSortLabel";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { SortDirection } from "@carpark/shared";

const DEFAULT_ROWS_PER_PAGE_OPTIONS = [10, 25, 50];
const PROGRESS_BAR_HEIGHT = 4;

export interface PaginatedTableColumn<T> {
  id: string;
  label: string;
  sortField?: string;
  align?: TableCellProps["align"];
  render: (row: T) => ReactNode;
}

export interface PaginatedTableProps<T> {
  columns: PaginatedTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string | number;
  totalItems: number;
  page: number;
  rowsPerPage: number;
  orderBy: string;
  sortBy: SortDirection;
  loading?: boolean;
  search?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  toolbarActions?: ReactNode;
  onPageChange: (nextPage: number) => void;
  onRowsPerPageChange: (nextLimit: number) => void;
  onSortChange: (nextOrderBy: string, nextSortBy: SortDirection) => void;
  onSearchChange?: (nextSearch: string) => void;
}

/**
 * Reusable Material UI paginated table with search input, sortable headers, and loading states.
 * @param props Table columns, row data, pagination state, and event handlers.
 */
export function PaginatedTable<T>({
  columns,
  rows,
  getRowKey,
  totalItems,
  page,
  rowsPerPage,
  orderBy,
  sortBy,
  loading = false,
  search = "",
  searchPlaceholder = "Search...",
  emptyMessage = "No records found.",
  toolbarActions,
  onPageChange,
  onRowsPerPageChange,
  onSortChange,
  onSearchChange,
}: PaginatedTableProps<T>) {
  function handleSortClick(field: string) {
    const isSameField = orderBy === field;
    const nextDirection =
      isSameField && sortBy === SortDirection.ASC
        ? SortDirection.DESC
        : SortDirection.ASC;
    onSortChange(field, nextDirection);
  }

  return (
    <Paper variant="outlined" sx={{ overflow: "hidden" }}>
      {(onSearchChange || toolbarActions) && (
        <Box
          sx={{
            p: 2,
            display: "flex",
            flexWrap: "wrap",
            gap: 2,
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid",
            borderColor: "divider",
          }}
        >
          {onSearchChange ? (
            <TextField
              size="small"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={searchPlaceholder}
              sx={{ minWidth: { xs: "100%", sm: 280 } }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" color="action" />
                    </InputAdornment>
                  ),
                  endAdornment: search ? (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        aria-label="Clear search"
                        onClick={() => onSearchChange("")}
                      >
                        <ClearIcon fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ) : null,
                },
              }}
            />
          ) : (
            <Box />
          )}
          {toolbarActions && <Box>{toolbarActions}</Box>}
        </Box>
      )}

      <Box sx={{ height: PROGRESS_BAR_HEIGHT }}>
        {loading && <LinearProgress sx={{ height: PROGRESS_BAR_HEIGHT }} />}
      </Box>

      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              {columns.map((column) => {
                const { sortField } = column;
                const isSorted = sortField === orderBy;
                const muiDirection =
                  sortBy === SortDirection.ASC ? "asc" : "desc";

                return (
                  <TableCell key={column.id} align={column.align ?? "left"}>
                    {sortField ? (
                      <TableSortLabel
                        active={isSorted}
                        direction={isSorted ? muiDirection : "asc"}
                        onClick={() => handleSortClick(sortField)}
                      >
                        {column.label}
                      </TableSortLabel>
                    ) : (
                      column.label
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} align="center" sx={{ py: 6 }}>
                  <CircularProgress size={28} />
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} align="center" sx={{ py: 6 }}>
                  <Typography variant="body2" color="text.secondary">
                    {emptyMessage}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={getRowKey(row)} hover>
                  {columns.map((column) => (
                    <TableCell key={column.id} align={column.align ?? "left"}>
                      {column.render(row)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={totalItems}
        page={Math.max(0, page - 1)}
        rowsPerPage={rowsPerPage}
        rowsPerPageOptions={DEFAULT_ROWS_PER_PAGE_OPTIONS}
        onPageChange={(_, nextZeroBasedPage) =>
          onPageChange(nextZeroBasedPage + 1)
        }
        onRowsPerPageChange={(event) =>
          onRowsPerPageChange(Number(event.target.value))
        }
      />
    </Paper>
  );
}
