import { ServiceContext } from "@/contexts/service.context";
import { useRouter } from "expo-router";
import React, { useContext } from "react";
import { View } from "react-native";
import { Button, Text, TextInput } from "react-native-paper";
import Toast from "react-native-toast-message";
import { defaultStyles } from "../../styles/default.style";

export function SearchLicensePlateView() {
  const serviceContext = useContext(ServiceContext);

  const router = useRouter();

  const [licensePlate, setLicensePlate] = React.useState("");

  async function searchCar() {
    try {
      const result = await serviceContext.carService.searchCarByLicensePlate(
        licensePlate
      );
      router.navigate(`/user/${result.owner_id}`);
      setLicensePlate("");
    } catch (err) {
      const error = err as Error;

      return Toast.show({
        type: "error",
        text1: `Search car by license plate not found! ${error.message}`,
        position: "top",
      });
    }
  }

  return (
    <View>
      <Text variant="titleLarge">Search car by license plate:</Text>

      <TextInput
        placeholder="Enter Car license plate"
        mode="outlined"
        value={licensePlate}
        onChangeText={setLicensePlate}
        style={defaultStyles.mt05}
      />

      <Button mode="contained" style={defaultStyles.mt05} onPress={searchCar}>
        Search
      </Button>
    </View>
  );
}
