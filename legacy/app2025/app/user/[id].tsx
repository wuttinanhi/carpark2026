import { ServiceContext } from "@/contexts/service.context";
import { IUserSharable } from "car-parking-reservation-library";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useContext } from "react";
import { Linking, View } from "react-native";
import { Button, Text } from "react-native-paper";
import { AppBarWrapper } from "../../components/commons/AppBarWrapper";
import { defaultStyles } from "../../styles/default.style";

export default function UserProfileScreen() {
  const serviceContext = useContext(ServiceContext);

  const router = useRouter();

  const { id } = useLocalSearchParams();

  const [userDetails, setUserDetails] = React.useState<IUserSharable>();

  async function loadUserData(userID: any) {
    const userData = await serviceContext.userService.get(userID);
    setUserDetails(userData);
  }

  React.useEffect(() => {
    if (id) {
      loadUserData(id);
    }
  }, [id]);

  if (!userDetails) {
    return null;
  }

  function gotoChatPage() {
    if (!userDetails) {
      return;
    }

    router.navigate(`/chat/${userDetails.id}`);
  }

  function callUser() {
    if (!userDetails) {
      return;
    }

    Linking.openURL(`tel:${userDetails.phone_number}`);
  }

  return (
    <>
      <AppBarWrapper title="User Profile" />

      <View style={defaultStyles.main}>
        <View style={defaultStyles.mt50}>
          <Text variant="displaySmall" style={defaultStyles.textCenter}>
            User Profile
          </Text>

          <View style={defaultStyles.mt10}>
            <Text variant="titleLarge" style={defaultStyles.textCenter}>
              {userDetails.firstname} {userDetails.lastname}
            </Text>
          </View>

          <View style={defaultStyles.mt10}>
            <Button
              mode="contained"
              onPress={gotoChatPage}
              style={defaultStyles.mb05}
            >
              Chat with this user
            </Button>

            <Button
              mode="contained"
              onPress={callUser}
              style={defaultStyles.mb05}
            >
              Telephone call
            </Button>
          </View>
        </View>
      </View>
    </>
  );
}
