import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useState, type FormEvent } from "react";
import type { UserFull } from "@carpark/shared";

export interface UserPasswordDialogProps {
  open: boolean;
  user: UserFull | null;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (userId: number, newPassword: string) => Promise<void>;
}

/**
 * Modal dialog for administrators to reset a target user's password.
 * @param props Dialog visibility, target user, and submit handler.
 */
export function UserPasswordDialog({
  open,
  user,
  submitting = false,
  onClose,
  onSubmit,
}: UserPasswordDialogProps) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorText, setErrorText] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      return;
    }
    if (!newPassword.trim()) {
      setErrorText("New password is required.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorText("Passwords do not match.");
      return;
    }
    setErrorText(null);
    await onSubmit(user.id, newPassword);
  }

  return (
    <Dialog
      open={open}
      onClose={submitting ? undefined : onClose}
      maxWidth="xs"
      fullWidth
    >
      <form onSubmit={(event) => void handleSubmit(event)} noValidate>
        <DialogTitle>Reset User Password</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Set a new password for{" "}
              <strong>{user ? `${user.username} (${user.email})` : ""}</strong>.
            </Typography>
            <TextField
              label="New Password"
              type="password"
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value);
                if (errorText) {
                  setErrorText(null);
                }
              }}
              required
              autoFocus
              fullWidth
              disabled={submitting}
            />
            <TextField
              label="Confirm Password"
              type="password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                if (errorText) {
                  setErrorText(null);
                }
              }}
              error={Boolean(errorText)}
              helperText={errorText}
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
            Update Password
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
