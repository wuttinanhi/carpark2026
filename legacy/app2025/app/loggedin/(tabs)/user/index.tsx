import { FetchError, ICar, IUserFull } from "car-parking-reservation-library";
import React, { useState } from "react";
import { View } from "react-native";
import { HeaderBanner } from "../../../../components/commons/HeaderBanner";
import { LogoutButton } from "../../../../components/users/LogoutButton";
import { UserProfileDisplay } from "../../../../components/users/UserProfileDisplay";
import { defaultStyles } from "../../../../styles/default.style";

import { ServiceContext } from "@/contexts/service.context";
import { Button, Text, TextInput } from "react-native-paper";
import Toast from "react-native-toast-message";
import { ErrorText } from "../../../../components/commons/ErrorText";
import { ModalWrapper } from "../../../../components/modals/ModalWrapper";

export default function UserScreen() {
  const serviceContext = React.useContext(ServiceContext);

  const [userData, setUserData] = useState<IUserFull | null>(null);

  const [modalMode, setModalMode] = React.useState<"add" | "edit">("add");
  const [modalEditData, setModalEditData] = React.useState<ICar | null>();
  const [modalVisible, setModalVisible] = React.useState(false);
  const [errorObj, setErrorObj] = React.useState<any>(null);
  const [modalButtonDisabled, setModalButtonDisabled] = React.useState(false);

  const [firstname, setFirstname] = React.useState("");
  const [lastname, setLastname] = React.useState("");
  const [phoneNumber, setPhoneNumber] = React.useState("");
  const [citizenId, setCitizenId] = React.useState("");

  async function loadData() {
    try {
      const res = await serviceContext.userService.getSelf();
      if (res) {
        setUserData(res);
        setFirstname(res.firstname);
        setLastname(res.lastname);
        setPhoneNumber(res.phone_number);
        setCitizenId(res.citizen_id);
      }
    } catch (err) {
      const error = err as FetchError;

      setErrorObj(error);

      console.log("UserScreen modalSubmitHandle", error, error.json);

      Toast.show({
        type: "error",
        text1: `Error Updating User ${error.message} ${error.json}`,
        position: "top",
      });
    }
  }

  React.useEffect(() => {
    loadData();
  }, []);

  function openModal() {
    setModalVisible(true);
  }

  function closeModal() {
    setErrorObj(null);
    setModalVisible(false);
  }

  async function modalSubmitHandle() {
    try {
      setModalButtonDisabled(true);

      await serviceContext.userService.updateProfile({
        citizen_id: citizenId,
        firstname: firstname,
        lastname: lastname,
        phone_number: phoneNumber,
      } as any);

      loadData();
      closeModal();
    } catch (err) {
      const error = err as FetchError;

      setErrorObj(error);

      console.log("UserScreen modalSubmitHandle", error.json);

      Toast.show({
        type: "error",
        text1: `Error Updating User ${error.message} ${error.json}`,
        position: "top",
      });
    } finally {
      setModalButtonDisabled(false);
    }
  }

  function renderModalContent() {
    return (
      <View>
        <Text variant="titleLarge" style={defaultStyles.mt05}>
          Edit Profile
        </Text>

        <TextInput
          placeholder="Firstname"
          mode="outlined"
          style={defaultStyles.mt05}
          value={firstname}
          onChangeText={setFirstname}
        />
        <ErrorText errObj={errorObj} keyName="firstname" />

        <TextInput
          placeholder="Lastname"
          mode="outlined"
          style={defaultStyles.mt05}
          value={lastname}
          onChangeText={setLastname}
        />
        <ErrorText errObj={errorObj} keyName="lastname" />

        <TextInput
          placeholder="Phone Number"
          mode="outlined"
          style={defaultStyles.mt05}
          value={phoneNumber}
          onChangeText={setPhoneNumber}
        />
        <ErrorText errObj={errorObj} keyName="phone_number" />

        <TextInput
          placeholder="Citizen ID"
          mode="outlined"
          style={defaultStyles.mt05}
          value={citizenId}
          onChangeText={setCitizenId}
        />
        <ErrorText errObj={errorObj} keyName="citizen_id" />

        <Button
          mode="contained"
          disabled={modalButtonDisabled}
          style={defaultStyles.mt05}
          onPress={modalSubmitHandle}
        >
          Edit
        </Button>

        <Button
          mode="outlined"
          disabled={modalButtonDisabled}
          style={defaultStyles.mt05}
          onPress={closeModal}
        >
          Cancel
        </Button>
      </View>
    );
  }

  return (
    <>
      <View style={defaultStyles.main}>
        {userData && (
          <>
            <HeaderBanner headerText={`Welcome, ${userData.firstname}`} />

            <View style={defaultStyles.mt05}>
              <UserProfileDisplay user={userData} onEditPress={openModal} />
            </View>

            <ModalWrapper
              visible={modalVisible}
              dismissable={false}
              onDissmiss={closeModal}
            >
              {renderModalContent()}
            </ModalWrapper>
          </>
        )}

        {/* <View style={defaultStyles.mt10}>
            <Card>
              <Card.Content>
                <Text variant="titleLarge">Payment</Text>
              </Card.Content>

              <Card.Actions>
                <GoToInvoicePageButton />
              </Card.Actions>
            </Card>
          </View> */}

        <View style={defaultStyles.mt10}>
          <LogoutButton />
        </View>
      </View>
    </>
  );
}
