import { extractApiErrorMessage, type UserFull } from "@carpark/shared";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Dialog, HelperText, Portal, TextInput } from "react-native-paper";
import { useServices } from "@/contexts/ServiceContext";
import { SnackbarVariant } from "@/enums/snackbar-variant.enum";

export interface EditProfileDialogProps {
  visible: boolean;
  user: UserFull;
  onDismiss: () => void;
}

/**
 * Modal dialog allowing the signed-in user to update their profile fields.
 * @param props Dialog visibility, current user profile, and dismiss handler.
 */
export function EditProfileDialog({
  visible,
  user,
  onDismiss,
}: EditProfileDialogProps) {
  const { services, refreshUser, showSnackbar } = useServices();
  const [firstname, setFirstname] = useState<string>(user.firstname);
  const [lastname, setLastname] = useState<string>(user.lastname);
  const [phoneNumber, setPhoneNumber] = useState<string>(user.phone_number);
  const [citizenId, setCitizenId] = useState<string>(user.citizen_id);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (visible) {
      setFirstname(user.firstname);
      setLastname(user.lastname);
      setPhoneNumber(user.phone_number);
      setCitizenId(user.citizen_id);
      setErrorMessage(null);
    }
  }, [visible, user]);

  const handleSave = async () => {
    if (
      !firstname.trim() ||
      !lastname.trim() ||
      !phoneNumber.trim() ||
      !citizenId.trim()
    ) {
      setErrorMessage("All profile fields are required.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      await services.users.updateMe({
        firstname: firstname.trim(),
        lastname: lastname.trim(),
        phone_number: phoneNumber.trim(),
        citizen_id: citizenId.trim(),
      });
      await refreshUser();
      showSnackbar("Profile updated", SnackbarVariant.SUCCESS);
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
        <Dialog.Title>Edit Profile</Dialog.Title>
        <Dialog.Content>
          <View style={styles.form}>
            <TextInput
              label="First Name"
              mode="outlined"
              value={firstname}
              onChangeText={setFirstname}
            />
            <TextInput
              label="Last Name"
              mode="outlined"
              value={lastname}
              onChangeText={setLastname}
            />
            <TextInput
              label="Phone Number"
              mode="outlined"
              keyboardType="phone-pad"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
            />
            <TextInput
              label="Citizen ID"
              mode="outlined"
              value={citizenId}
              onChangeText={setCitizenId}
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
            onPress={() => void handleSave()}
            loading={submitting}
            disabled={submitting}
          >
            Save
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
