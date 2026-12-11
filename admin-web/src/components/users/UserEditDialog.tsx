import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useState, type FormEvent } from "react";
import type { UpdateUserDto, UserFull } from "@carpark/shared";

export interface UserEditDialogProps {
  open: boolean;
  user: UserFull | null;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (userId: number, dto: UpdateUserDto) => Promise<void>;
}

interface UserEditErrors {
  firstname?: string;
  lastname?: string;
  phone_number?: string;
  citizen_id?: string;
}

/**
 * Modal dialog for administrators to update a user's profile attributes.
 * @param props Dialog visibility, target user, and submit handler.
 */
export function UserEditDialog({
  open,
  user,
  submitting = false,
  onClose,
  onSubmit,
}: UserEditDialogProps) {
  const [firstname, setFirstname] = useState(user?.firstname ?? "");
  const [lastname, setLastname] = useState(user?.lastname ?? "");
  const [phoneNumber, setPhoneNumber] = useState(user?.phone_number ?? "");
  const [citizenId, setCitizenId] = useState(user?.citizen_id ?? "");
  const [errors, setErrors] = useState<UserEditErrors>({});

  function validate(): UpdateUserDto | null {
    const nextErrors: UserEditErrors = {};
    const trimmedFirst = firstname.trim();
    const trimmedLast = lastname.trim();
    const trimmedPhone = phoneNumber.trim();
    const trimmedCitizen = citizenId.trim();

    if (!trimmedFirst) {
      nextErrors.firstname = "First name is required.";
    }
    if (!trimmedLast) {
      nextErrors.lastname = "Last name is required.";
    }
    if (!trimmedPhone) {
      nextErrors.phone_number = "Phone number is required.";
    }
    if (!trimmedCitizen) {
      nextErrors.citizen_id = "Citizen ID is required.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return null;
    }

    return {
      firstname: trimmedFirst,
      lastname: trimmedLast,
      phone_number: trimmedPhone,
      citizen_id: trimmedCitizen,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      return;
    }
    const payload = validate();
    if (!payload) {
      return;
    }
    await onSubmit(user.id, payload);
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
          Edit User{user ? `: ${user.username}` : ""}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField
              label="First Name"
              value={firstname}
              onChange={(event) => setFirstname(event.target.value)}
              error={Boolean(errors.firstname)}
              helperText={errors.firstname}
              required
              autoFocus
              fullWidth
              disabled={submitting}
            />
            <TextField
              label="Last Name"
              value={lastname}
              onChange={(event) => setLastname(event.target.value)}
              error={Boolean(errors.lastname)}
              helperText={errors.lastname}
              required
              fullWidth
              disabled={submitting}
            />
            <TextField
              label="Phone Number"
              value={phoneNumber}
              onChange={(event) => setPhoneNumber(event.target.value)}
              error={Boolean(errors.phone_number)}
              helperText={errors.phone_number}
              required
              fullWidth
              disabled={submitting}
            />
            <TextField
              label="Citizen ID"
              value={citizenId}
              onChange={(event) => setCitizenId(event.target.value)}
              error={Boolean(errors.citizen_id)}
              helperText={errors.citizen_id}
              required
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
