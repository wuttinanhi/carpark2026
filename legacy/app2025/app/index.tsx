import React, { useContext, useEffect, useState } from "react";
import { Alert, Image, View } from "react-native";
import { Button, Text, TextInput } from "react-native-paper";
import Toast from "react-native-toast-message";
import { ErrorText } from "../components/commons/ErrorText";

import { ServiceContext } from "@/contexts/service.context";
import { getServiceAPIURL } from "@/services/service";
import { FetchError } from "car-parking-reservation-library";
import { useRouter } from "expo-router";
import { defaultStyles } from "../styles/default.style";

export default function HomeScreen() {
  const serviceContext = useContext(ServiceContext);

  const router = useRouter();

  const [loggingIn, setLoggingIn] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loginButtonDisabled, setLoginButtonDisabled] = useState(false);

  const [errorObject, setErrorObject] = useState<any>(null);

  const [apiURL, setApiURL] = useState("NONE");

  async function doLogin() {
    // Toast.show({
    //   type: "info",
    //   text1: `logging in`,
    //   position: "top",
    // });

    try {
      setLoginButtonDisabled(true);

      const resp = await serviceContext.authService.login({ email, password });

      // Toast.show({
      //   type: "info",
      //   text1: `resp: ${JSON.stringify(resp)}`,
      //   position: "top",
      // });

      if (resp.token) {
        serviceContext.setJWT(resp.token);
        router.navigate("/loggedin/(tabs)");
      }
    } catch (err) {
      const error = err as FetchError;

      console.log("err", error);

      // ${JSON.stringify(error)}
      Toast.show({
        type: "error",
        // text1: `${error.message} ${JSON.stringify(error.getJson())} `,
        text1: `${error.name} ${error.message} `,
        position: "top",
      });

      // Alert.alert(`${error.name} ${error.message}`);

      Alert.alert(JSON.stringify(error.json));
    } finally {
      setLoginButtonDisabled(false);
    }
  }

  async function gotoRegisterPage() {
    router.navigate("/user/register");
  }

  async function tryLoginOnStart() {
    try {
      const savedAccessToken = serviceContext.getJWT();

      if (savedAccessToken) {
        const checkTokenResult = await serviceContext.userService.getSelf();

        if (!checkTokenResult) {
          setLoggingIn(false);
          serviceContext.setJWT("");
          return;
        }

        setLoggingIn(true);

        // router.navigate("/loggedin/(tabs)");
      }
    } catch (error) {
      console.log("tryLoginOnStart error", error);

      Toast.show({
        type: "error",
        text1: "Unable to validate session",
        position: "top",
      });

      serviceContext.setJWT("");
    } finally {
      setTimeout(() => {
        setLoggingIn(false);
      }, 1000);
    }
  }

  // auto fill email and password then dev
  useEffect(() => {
    if (__DEV__) {
      setEmail("adam@example.com");
      setPassword("adam-password");

      Toast.show({
        type: "success",
        text1: "DEV MODE: AUTO LOGIN",
        position: "top",
        autoHide: true,
        visibilityTime: 5000,
      });
    }

    tryLoginOnStart();

    async function fetchAPIURL() {
      const result = await getServiceAPIURL();

      setApiURL(result);
    }

    fetchAPIURL();
  }, []);

  return (
    <View style={defaultStyles.main} key="default">
      <Text
        variant="titleLarge"
        style={{ ...defaultStyles.textCenter, ...defaultStyles.mt20 }}
      >
        Welcome to Car Parking Reservation
      </Text>

      <Image
        source={require("../assets/images/parking_lot.png")}
        style={defaultStyles.imageLarge}
      />

      {loggingIn ? (
        <Text
          variant="titleMedium"
          style={{ ...defaultStyles.textCenter, ...defaultStyles.mt20 }}
        >
          Logging you in...
        </Text>
      ) : (
        <View style={defaultStyles.formBody}>
          <TextInput
            label="Email"
            mode="outlined"
            value={email}
            onChangeText={(text) => setEmail(text)}
            style={defaultStyles.formSpace}
          />
          <ErrorText errObj={errorObject} keyName="email" />

          <TextInput
            label="Password"
            mode="outlined"
            secureTextEntry={true}
            value={password}
            onChangeText={(text) => setPassword(text)}
            style={defaultStyles.formSpace}
          />
          <ErrorText errObj={errorObject} keyName="password" />

          <Button
            mode="contained"
            onPress={doLogin}
            disabled={loginButtonDisabled}
            style={{ ...defaultStyles.formSpace, ...defaultStyles.mt10 }}
          >
            Login
          </Button>

          <Button
            mode="outlined"
            onPress={gotoRegisterPage}
            style={defaultStyles.mt05}
          >
            Register
          </Button>

          <Text
            variant="labelMedium"
            style={{ ...defaultStyles.textCenter, marginTop: 50 }}
          >
            API URL: {apiURL}
          </Text>
        </View>
      )}
    </View>
  );
}
