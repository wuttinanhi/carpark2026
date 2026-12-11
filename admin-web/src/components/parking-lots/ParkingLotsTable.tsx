import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import type { ParkingLotDetail } from "@carpark/shared";

export interface ParkingLotsTableProps {
  lots: ParkingLotDetail[];
  selectedIds: number[];
  onToggleSelect: (lotId: number) => void;
  onToggleSelectAll: () => void;
  onEdit: (lot: ParkingLotDetail) => void;
  onDelete: (lot: ParkingLotDetail) => void;
}

/**
 * Tabular representation of parking lots with row selection checkboxes and row actions.
 * @param props Parking lot records, selection state, and row action handlers.
 */
export function ParkingLotsTable({
  lots,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onEdit,
  onDelete,
}: ParkingLotsTableProps) {
  const allSelected =
    lots.length > 0 && lots.every((lot) => selectedIds.includes(lot.id));
  const someSelected =
    selectedIds.length > 0 && !allSelected;

  return (
    <Paper variant="outlined" sx={{ overflow: "hidden" }}>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">
                <Checkbox
                  size="small"
                  indeterminate={someSelected}
                  checked={allSelected}
                  disabled={lots.length === 0}
                  onChange={onToggleSelectAll}
                  slotProps={{ input: { "aria-label": "Select all parking lots" } }}
                />
              </TableCell>
              <TableCell>ID</TableCell>
              <TableCell>Location</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Occupancy</TableCell>
              <TableCell>Active Occupant</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {lots.map((lot) => {
              const isSelected = selectedIds.includes(lot.id);
              return (
                <TableRow key={lot.id} hover selected={isSelected}>
                  <TableCell padding="checkbox">
                    <Checkbox
                      size="small"
                      checked={isSelected}
                      onChange={() => onToggleSelect(lot.id)}
                      slotProps={{
                        input: { "aria-label": `Select ${lot.location}` },
                      }}
                    />
                  </TableCell>
                  <TableCell>{lot.id}</TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {lot.location}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={lot.open_status ? "Open" : "Closed"}
                      color={lot.open_status ? "success" : "default"}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={lot.available ? "Available" : "Occupied"}
                      color={lot.available ? "info" : "warning"}
                      variant={lot.available ? "outlined" : "filled"}
                    />
                  </TableCell>
                  <TableCell>
                    {!lot.available && (lot.car || lot.user) ? (
                      <Box>
                        {lot.car && (
                          <Typography variant="body2">
                            {lot.car.license_plate} ({lot.car.car_type})
                          </Typography>
                        )}
                        {lot.user && (
                          <Typography variant="caption" color="text.secondary">
                            {lot.user.username} ({lot.user.email})
                          </Typography>
                        )}
                      </Box>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        -
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell align="right">
                    <Stack
                      direction="row"
                      spacing={0.5}
                      sx={{ justifyContent: "flex-end" }}
                    >
                      <Tooltip title="Edit parking lot">
                        <IconButton
                          size="small"
                          aria-label={`Edit ${lot.location}`}
                          onClick={() => onEdit(lot)}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete parking lot">
                        <IconButton
                          size="small"
                          color="error"
                          aria-label={`Delete ${lot.location}`}
                          onClick={() => onDelete(lot)}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}
