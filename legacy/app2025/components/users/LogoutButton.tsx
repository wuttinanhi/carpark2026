import { ServiceContext } from "@/contexts/service.context";
import { useRouter } from "expo-router";
import * as React from "react";
import { Button } from "react-native-paper";

export const LogoutButton = () => {
  const serviceContext = React.useContext(ServiceContext);

  const router = useRouter();

  async function doLogout() {
    serviceContext.setJWT("");
    router.navigate("/");
  }

  return (
    <Button mode="contained" onPress={doLogout}>
      Logout
    </Button>
  );
};
