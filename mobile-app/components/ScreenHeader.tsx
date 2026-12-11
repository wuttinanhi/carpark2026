import { useRouter } from "expo-router";
import { Appbar } from "react-native-paper";

export interface ScreenHeaderProps {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
}

/**
 * Material Design top app bar with optional back navigation.
 * @param props Header title and back navigation options.
 */
export function ScreenHeader({
  title,
  showBack = false,
  onBack,
}: ScreenHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    router.back();
  };

  return (
    <Appbar.Header elevated>
      {showBack ? <Appbar.BackAction onPress={handleBack} /> : null}
      <Appbar.Content title={title} />
    </Appbar.Header>
  );
}
