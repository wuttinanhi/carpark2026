import { extractApiErrorMessage } from "@carpark/shared";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Dialog, HelperText, Portal, TextInput } from "react-native-paper";
import { useServices } from "@/contexts/ServiceContext";
import { SnackbarVariant } from "@/enums/snackbar-variant.enum";

export interface ChangePasswordDialogProps {
  visible: boolean;
  onDismiss: () => void;
}

/**
 * Modal dialog allowing the signed-in user to change their password.
 * @param props Dialog visibility and dismiss callback.
 */
export function ChangePasswordDialog({
  visible,
  onDismiss,
}: ChangePasswordDialogProps) {
  const { services, showSnackbar } = useServices();
  const [currentPassword, setCurrentPassword] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (visible) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setErrorMessage(null);
    }
  }, [visible]);

  const handleSubmit = async () => {
    if (!currentPassword || !newPassword) {
      setErrorMessage("Current password and new password are required.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("New password and confirmation do not match.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      await services.auth.changePassword({
        password: currentPassword,
        new_password: newPassword,
      });
      showSnackbar("Password updated", SnackbarVariant.SUCCESS);
      onDismiss();
    } catch (err) {
      setErrorMessage(extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={submitting ? undefined : onDismiss}>
        <Dialog.Title>Change Password</Dialog.Title>
        <Dialog.Content>
          <View style={styles.form}>
            <TextInput
              label="Current Password"
              mode="outlined"
              secureTextEntry
              value={currentPassword}
              onChangeText={setCurrentPassword}
            />
            <TextInput
              label="New Password"
              mode="outlined"
              secureTextEntry
              value={newPassword}
              onChangeText={setNewPassword}
            />
            <TextInput
              label="Confirm New Password"
              mode="outlined"
              secureTextEntry
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />
            {errorMessage ? (
              <HelperText type="error" visible>
                {errorMessage}
              </HelperText>
            ) : null}
          </View>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss} disabled={submitting}>
            Cancel
          </Button>
          <Button
            mode="contained"
            onPress={() => void handleSubmit()}
            loading={submitting}
            disabled={submitting}
          >
            Update
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 10,
  },
});
