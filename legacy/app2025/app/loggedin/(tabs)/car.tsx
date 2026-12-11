import { ServiceContext } from "@/contexts/service.context";
import { FetchError, ICar } from "car-parking-reservation-library";
import React, { useContext } from "react";
import { ScrollView, View } from "react-native";
import { Button, Text, TextInput } from "react-native-paper";
import Toast from "react-native-toast-message";
import { CarCard } from "../../../components/car/CarCard";
import { SearchLicensePlateView } from "../../../components/car/SearchLicensePlateInput";
import { ErrorText } from "../../../components/commons/ErrorText";
import { FloatingButton } from "../../../components/commons/FloatingButton";
import { HeaderBanner } from "../../../components/commons/HeaderBanner";
import { ModalWrapper } from "../../../components/modals/ModalWrapper";
import { defaultStyles } from "../../../styles/default.style";

export default function CarScreen() {
  const serviceContext = useContext(ServiceContext);

  const [invoiceList, setInvoiceList] = React.useState<ICar[]>([]);

  const [modalMode, setModalMode] = React.useState<"add" | "edit">("add");
  const [modalEditData, setModalEditData] = React.useState<ICar | null>();
  const [modalVisible, setModalVisible] = React.useState(false);
  const [carType, setCarType] = React.useState("");
  const [carLicensePlate, setCarLicensePlate] = React.useState("");
  const [errorObj, setErrorObj] = React.useState<FetchError | undefined>();
  const [carModalButtonDisabled, setCarModalButtonDisabled] =
    React.useState(false);

  async function loadData() {
    const result = await serviceContext.carService.listCar({
      page: 1,
      limit: 10,
      order_by: "id",
      sort_by: "ASC",
    });

    setInvoiceList(result);
  }

  React.useEffect(() => {
    loadData();
  }, []);

  function openModal() {
    setModalVisible(true);
  }

  function closeModal() {
    // reset form
    setCarType("");
    setCarLicensePlate("");
    setErrorObj(undefined);
    // close modal
    setModalVisible(false);
  }

  async function modalSubmitHandle() {
    try {
      setCarModalButtonDisabled(true);

      if (modalMode === "add") {
        await serviceContext.carService.addCar({
          type: carType,
          license_plate: carLicensePlate,
        });
      } else if (modalMode === "edit" && modalEditData) {
        await serviceContext.carService.updateCar({
          id: modalEditData.id,
          type: carType,
          license_plate: carLicensePlate,
        });
      }

      console.log(modalMode, modalEditData);

      loadData();
      closeModal();
    } catch (err) {
      const error = err as FetchError;

      setErrorObj(error);

      console.log("CarScreen modalSubmitHandle error", error.getJson());

      return Toast.show({
        type: "error",
        text1: `Fail to update car ${error.message} ${JSON.stringify(
          error.getJson()
        )}`,
        position: "top",
      });
    } finally {
      setCarModalButtonDisabled(false);
    }
  }

  function renderModalContent() {
    return (
      <View>
        <Text variant="titleLarge" style={defaultStyles.mt05}>
          {modalMode === "add" ? "Add" : "Edit"} car
        </Text>

        {/* {carModalErrorObj instanceof CarError && (
          <ErrorTextRed message={carModalErrorObj.message} />
        )} */}

        <TextInput
          placeholder="Car Type"
          mode="outlined"
          style={defaultStyles.mt05}
          value={carType}
          onChangeText={setCarType}
        />
        {errorObj && <ErrorText errObj={errorObj.getJson()} keyName="type" />}

        <TextInput
          placeholder="Car License Plate"
          mode="outlined"
          style={defaultStyles.mt05}
          value={carLicensePlate}
          onChangeText={setCarLicensePlate}
        />
        {errorObj && (
          <ErrorText errObj={errorObj.getJson()} keyName="license_plate" />
        )}

        <Button
          mode="contained"
          disabled={carModalButtonDisabled}
          style={defaultStyles.mt05}
          onPress={modalSubmitHandle}
        >
          {modalMode === "add" ? "Add" : "Edit"} Car
        </Button>

        <Button
          mode="outlined"
          disabled={carModalButtonDisabled}
          style={defaultStyles.mt05}
          onPress={closeModal}
        >
          Cancel
        </Button>
      </View>
    );
  }

  function onAddCarPress() {
    setModalEditData(null);
    setCarType("");
    setCarLicensePlate("");
    setModalMode("add");
    openModal();
  }

  function onEditPress(data: ICar) {
    setModalEditData(data);
    setCarType(data.type);
    setCarLicensePlate(data.license_plate);
    setModalMode("edit");
    openModal();
  }

  function renderRecord(v: ICar, i: number) {
    return (
      <CarCard
        key={i}
        car={v}
        onEditPress={onEditPress}
        reloadHandler={() => loadData()}
      />
    );
  }

  return (
    <>
      <View style={defaultStyles.main}>
        <HeaderBanner headerText="Car" />

        <View style={defaultStyles.mb10}>
          <SearchLicensePlateView />
        </View>

        <ScrollView>
          {invoiceList.map((v: any, i: any) => renderRecord(v, i))}
        </ScrollView>

        <FloatingButton onPress={onAddCarPress} />
      </View>

      <ModalWrapper
        visible={modalVisible}
        dismissable={false}
        onDissmiss={closeModal}
      >
        {renderModalContent()}
      </ModalWrapper>
    </>
  );
}
