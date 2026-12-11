import AsyncStorage from "@react-native-async-storage/async-storage";

export async function localStorageSetAccessToken(token: string) {
  await AsyncStorage.setItem("accessToken", token);
}

export async function localStorageGetAccessToken() {
  try {
    const accessToken = await AsyncStorage.getItem("accessToken");

    if (!accessToken) {
      return null;
    }

    return accessToken;
  } catch (error) {
    return null;
  }
}

export async function localStorageRemoveAccessToken() {
  await AsyncStorage.removeItem("accessToken");
}
