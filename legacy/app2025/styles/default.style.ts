import { StyleSheet } from "react-native";

export const defaultStyles = StyleSheet.create({
  //basic
  fullHeight: {
    height: "100%",
  },
  main: {
    paddingVertical: "5%",
    paddingHorizontal: "5%",
    height: "100%",
  },
  //text
  textCenter: { textAlign: "center" },
  redText: { color: "red" },
  // form
  formBody: { marginVertical: "5%" },
  formSpace: { marginTop: "2%" },
  // image
  imageLarge: {
    // width: "100%",
    // width: "80%",
    // height: "50%",
    width: "100%",
    height: "40%",
    // resizeMode: "contain",
    marginLeft: "auto",
    marginRight: "auto",
    marginVertical: 0,
  },
  // margin
  mt05: { marginTop: 10 },
  mt10: { marginTop: "10%" },
  mt20: { marginTop: "20%" },
  mt30: { marginTop: "30%" },
  mt40: { marginTop: "40%" },
  mt50: { marginTop: "50%" },
  mb05: { marginBottom: "5%" },
  mb10: { marginBottom: "10%" },
  mb20: { marginBottom: "20%" },
  mb30: { marginBottom: "30%" },
  mb40: { marginBottom: "40%" },
  mb50: { marginBottom: "50%" },
});
