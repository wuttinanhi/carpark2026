import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, List, Text, TextInput } from "react-native-paper";
import { useServices } from "@/contexts/ServiceContext";
import { SnackbarVariant } from "@/enums/snackbar-variant.enum";
import { getDefaultApiUrl } from "@/services/api-url-storage";

export interface ApiUrlSectionProps {
  defaultExpanded?: boolean;
  onInputFocus?: () => void;
}

/**
 * Expandable API server URL configuration panel persisted via AsyncStorage.
 * @param props Optional initial expansion state and input focus callback.
 */
export function ApiUrlSection({
  defaultExpanded = false,
  onInputFocus,
}: ApiUrlSectionProps) {
  const { apiUrl, setApiUrl, resetApiUrl, showSnackbar } = useServices();
  const defaultApiUrl = getDefaultApiUrl();
  const [expanded, setExpanded] = useState<boolean>(defaultExpanded);
  const [draftUrl, setDraftUrl] = useState<string>(apiUrl);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    setDraftUrl(apiUrl);
  }, [apiUrl]);

  const handleSave = async () => {
    const trimmed = draftUrl.trim();
    if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
      showSnackbar(
        "API URL must start with http:// or https://",
        SnackbarVariant.ERROR,
      );
      return;
    }

    setSaving(true);
    try {
      await setApiUrl(trimmed);
      showSnackbar("API URL updated", SnackbarVariant.SUCCESS);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      await resetApiUrl();
      showSnackbar("API URL reset to default", SnackbarVariant.INFO);
    } finally {
      setSaving(false);
    }
  };

  return (
    <List.Accordion
      title="API Server Settings"
      description={apiUrl}
      expanded={expanded}
      onPress={() => setExpanded((prev) => !prev)}
      left={(props) => <List.Icon {...props} icon="server-network" />}
      style={styles.accordion}
    >
      <View style={styles.content}>
        <Text variant="bodySmall" style={styles.hint}>
          Build default: {defaultApiUrl}. Tap Reset to restore the build default
          or enter a custom URL.
        </Text>
        <TextInput
          label="API Base URL"
          mode="outlined"
          value={draftUrl}
          onChangeText={setDraftUrl}
          onFocus={onInputFocus}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          style={styles.input}
        />
        <View style={styles.actions}>
          <Button
            mode="outlined"
            onPress={() => void handleReset()}
            disabled={saving}
            style={styles.button}
          >
            Reset
          </Button>
          <Button
            mode="contained"
            onPress={() => void handleSave()}
            loading={saving}
            disabled={saving}
            style={styles.button}
          >
            Save URL
          </Button>
        </View>
      </View>
    </List.Accordion>
  );
}

const styles = StyleSheet.create({
  accordion: {
    borderRadius: 8,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 10,
  },
  hint: {
    opacity: 0.75,
  },
  input: {
    backgroundColor: "#FFFFFF",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
  button: {
    minWidth: 96,
  },
});
