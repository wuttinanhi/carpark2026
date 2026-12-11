import { StyleSheet, View } from "react-native";
import { Card, Icon, Text } from "react-native-paper";
import { ScreenHeader } from "./ScreenHeader";

export interface PlaceholderScreenProps {
  title: string;
  subtitle: string;
  description: string;
  showBack?: boolean;
}

/**
 * Clean placeholder layout for routes scheduled for Phase 11 implementation.
 * @param props Screen header and informational copy.
 */
export function PlaceholderScreen({
  title,
  subtitle,
  description,
  showBack = false,
}: PlaceholderScreenProps) {
  return (
    <View style={styles.container}>
      <ScreenHeader title={title} showBack={showBack} />
      <View style={styles.body}>
        <Card mode="outlined" style={styles.card}>
          <Card.Content style={styles.cardContent}>
            <Icon source="wrench-outline" size={40} />
            <Text variant="titleMedium" style={styles.title}>
              {subtitle}
            </Text>
            <Text variant="bodyMedium" style={styles.description}>
              {description}
            </Text>
          </Card.Content>
        </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  body: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: "#FFFFFF",
  },
  cardContent: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 24,
  },
  title: {
    textAlign: "center",
  },
  description: {
    textAlign: "center",
    opacity: 0.75,
  },
});
