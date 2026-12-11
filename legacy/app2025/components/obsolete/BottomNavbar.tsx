import IndexReservationScreen from "@/app/loggedin/(tabs)";
import CarScreen from "@/app/loggedin/(tabs)/car";
import ChatListScreen from "@/app/loggedin/(tabs)/chat";
import UserMeScreen from "@/app/loggedin/(tabs)/user";
import * as React from "react";
import { BottomNavigation } from "react-native-paper";

const ReservationRoute = () => <IndexReservationScreen />;
const CarRoute = () => <CarScreen />;
const ChatRoute = () => <ChatListScreen />;
const UserRoute = () => <UserMeScreen />;

const BottomNavbar = () => {
  const [index, setIndex] = React.useState(0);

  const [routes] = React.useState([
    {
      key: "Reservation",
      title: "Reservation",
      focusedIcon: "heart",
      unfocusedIcon: "heart-outline",
    },
    {
      key: "Car",
      title: "Car",
      focusedIcon: "car",
      unfocusedIcon: "car",
    },
    {
      key: "Chat",
      title: "Chat",
      focusedIcon: "chat",
      unfocusedIcon: "chat-outline",
    },
    {
      key: "User",
      title: "User",
      focusedIcon: "account",
      unfocusedIcon: "account-outline",
    },
  ]);

  const renderScene = BottomNavigation.SceneMap({
    Reservation: ReservationRoute,
    Car: CarRoute,
    Chat: ChatRoute,
    User: UserRoute,
  });

  return (
    <BottomNavigation
      navigationState={{ index, routes }}
      onIndexChange={setIndex}
      renderScene={renderScene}
    />
  );
};

export default BottomNavbar;
