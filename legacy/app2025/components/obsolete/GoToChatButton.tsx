import { useRouter } from "expo-router";
import React from "react";
import { Button } from "react-native-paper";

export const GoToChatPageButton = () => {
  const router = useRouter();

  function gotoChatPage() {
    // TODO
    // router.navigate("/chat");
  }

  return (
    <Button mode="contained" onPress={gotoChatPage}>
      Chat Page
    </Button>
  );
};
