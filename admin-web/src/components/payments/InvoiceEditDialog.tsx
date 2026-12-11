import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useState, type FormEvent } from "react";
import {
  InvoiceStatus,
  type AdminUpdateInvoiceDto,
  type Invoice,
} from "@carpark/shared";

export interface InvoiceEditDialogProps {
  open: boolean;
  invoice: Invoice | null;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (invoiceId: number, dto: AdminUpdateInvoiceDto) => Promise<void>;
}

interface InvoiceFormErrors {
  charge_amount?: string;
}

const INVOICE_STATUS_OPTIONS = Object.values(InvoiceStatus);

/**
 * Modal dialog allowing administrators to update an invoice's amount, status, and description.
 * @param props Dialog visibility, target invoice, and submit handler.
 */
export function InvoiceEditDialog({
  open,
  invoice,
  submitting = false,
  onClose,
  onSubmit,
}: InvoiceEditDialogProps) {
  const [chargeAmountInput, setChargeAmountInput] = useState(
    invoice ? String(invoice.charge_amount) : "0",
  );
  const [status, setStatus] = useState<InvoiceStatus>(
    invoice?.status ?? InvoiceStatus.UNPAID,
  );
  const [description, setDescription] = useState(invoice?.description ?? "");
  const [errors, setErrors] = useState<InvoiceFormErrors>({});

  function validate(): AdminUpdateInvoiceDto | null {
    const nextErrors: InvoiceFormErrors = {};
    const parsedAmount = Number(chargeAmountInput);

    if (
      chargeAmountInput.trim().length === 0 ||
      !Number.isFinite(parsedAmount) ||
      parsedAmount < 0
    ) {
      nextErrors.charge_amount = "Charge amount must be 0 or greater.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return null;
    }

    return {
      charge_amount: Math.round(parsedAmount * 100) / 100,
      status,
      description: description.trim(),
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!invoice) {
      return;
    }
    const payload = validate();
    if (!payload) {
      return;
    }
    await onSubmit(invoice.id, payload);
  }

  return (
    <Dialog
      open={open}
      onClose={submitting ? undefined : onClose}
      maxWidth="xs"
      fullWidth
    >
      <form onSubmit={(event) => void handleSubmit(event)} noValidate>
        <DialogTitle>
          Edit Invoice{invoice ? ` #${invoice.id}` : ""}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField
              label="Charge Amount (THB)"
              type="number"
              value={chargeAmountInput}
              onChange={(event) => setChargeAmountInput(event.target.value)}
              error={Boolean(errors.charge_amount)}
              helperText={errors.charge_amount}
              slotProps={{
                htmlInput: {
                  min: 0,
                  step: "0.01",
                },
              }}
              required
              autoFocus
              fullWidth
              disabled={submitting}
            />
            <TextField
              select
              label="Status"
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as InvoiceStatus)
              }
              required
              fullWidth
              disabled={submitting}
            >
              {INVOICE_STATUS_OPTIONS.map((option) => (
                <MenuItem key={option} value={option}>
                  {option}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              multiline
              minRows={2}
              fullWidth
              disabled={submitting}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting}
            startIcon={
              submitting ? <CircularProgress size={16} color="inherit" /> : null
            }
          >
            Save
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
