import { AppBarWrapper } from "@/components/commons/AppBarWrapper";
import { ErrorText } from "@/components/commons/ErrorText";
import { HeaderBanner } from "@/components/commons/HeaderBanner";
import { ServiceContext } from "@/contexts/service.context";
import { defaultStyles } from "@/styles/default.style";
import { ICar, IParkingLotAvailable } from "car-parking-reservation-library";
import { useRouter } from "expo-router";
import React, { useContext, useEffect, useState } from "react";
import { View } from "react-native";
import { Button, Text } from "react-native-paper";
import { Dropdown, Option } from "react-native-paper-dropdown";
import Toast from "react-native-toast-message";

export default function CreateReservationScreen() {
  const serviceContext = useContext(ServiceContext);

  const router = useRouter();

  const [carList, setCarList] = useState<ICar[]>([]);

  const [parkingLotList, setParkingLotList] = useState<IParkingLotAvailable[]>(
    []
  );

  const [createButtonDisabled, setCreateButtonDisabled] = useState(false);
  const [errorObj, setErrorObj] = useState<any>(null);
  const [carDropdownOptions, setCarDropdownOptions] = useState<Option[]>([]);
  const [parkingLotDropdownOptions, setParkingLotDropdownOptions] = useState<
    Option[]
  >([]);

  const [selectedCarId, setSelectedCar] = useState(0);
  const [selectedParkingLotId, setSelectedParkingLot] = useState(0);

  async function doCreateReservation() {
    try {
      setCreateButtonDisabled(true);

      const result = await serviceContext.reservationService.createReservation({
        car_id: selectedCarId,
        parking_lot_id: selectedParkingLotId,
      });

      console.log("create reservation result", result);

      Toast.show({
        type: "success",
        text1: `Reservation created #${result.reservation.id}`,
        position: "top",
      });

      router.navigate("/loggedin/(tabs)");
    } catch (err) {
      setErrorObj(err);

      const error = err as Error;

      return Toast.show({
        type: "error",
        text1: error.message,
        position: "top",
      });
    } finally {
      setCreateButtonDisabled(false);
    }
  }

  async function loadData() {
    const carListResult = await serviceContext.carService.listCar({
      limit: 10,
      page: 1,
      order_by: "id",
      sort_by: "ASC",
    });

    const parkingLotListResult =
      await serviceContext.parkingLotService.listParkingLot();

    setCarList(carListResult);
    setParkingLotList(parkingLotListResult.filter((v) => v.available));

    console.log("car list", carListResult);
    console.log("parking lot list", parkingLotListResult);

    setCarDropdownOptions(
      carListResult.map((v) => ({
        label: `${v.type} (${v.license_plate})`,
        value: v.id.toString(),
      }))
    );

    setParkingLotDropdownOptions(
      parkingLotListResult
        .filter((v) => v.available)
        .filter((v) => v.open_status)
        .map((v) => ({
          label: `${v.location}`,
          value: v.id.toString(),
        }))
    );
  }

  useEffect(() => {
    loadData();
  }, []);

  if (!carList && !parkingLotList) {
    return null;
  }

  return (
    <>
      <AppBarWrapper title="Create Reservation " />

      <View style={defaultStyles.mt20} />

      <View style={defaultStyles.main}>
        <HeaderBanner headerText="New Reservation" />

        <View style={defaultStyles.formBody}>
          <View style={defaultStyles.mb05}>
            <Text variant="titleMedium">Car:</Text>

            <Dropdown
              label="Car"
              mode="outlined"
              value={selectedCarId.toString()}
              onSelect={(v: any) => {
                console.log("selected car", v);

                if (!v) {
                  setSelectedCar(0);
                  return;
                }

                setSelectedCar(v);
              }}
              options={carDropdownOptions}
            />

            <ErrorText errObj={errorObj} keyName="car_id" />
          </View>

          <View style={defaultStyles.mb05}>
            <Text variant="titleMedium">Parking Lot:</Text>

            <Dropdown
              label="Parking Lot"
              mode="outlined"
              value={selectedParkingLotId.toString()}
              onSelect={(v: any) => {
                console.log("selected parking lot", v);

                if (!v) {
                  setSelectedParkingLot(0);
                  return;
                }

                setSelectedParkingLot(v);
              }}
              options={parkingLotDropdownOptions}
            />

            <ErrorText errObj={errorObj} keyName="parking_lot_id" />
          </View>

          <View style={defaultStyles.mb05}>
            <Button
              mode="contained"
              onPress={doCreateReservation}
              disabled={createButtonDisabled}
              style={defaultStyles.formSpace}
            >
              Create Reservation
            </Button>
          </View>
        </View>
      </View>
    </>
  );
}
