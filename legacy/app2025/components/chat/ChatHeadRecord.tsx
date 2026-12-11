import { IChatHead } from "car-parking-reservation-library";
import { useRouter } from "expo-router";
import React from "react";
import { StyleSheet } from "react-native";
import { Avatar, Card } from "react-native-paper";

export interface ChatHeadRecordProps {
  chatHead: IChatHead;
}

export const ChatHeadRecord = (props: ChatHeadRecordProps) => {
  const router = useRouter();

  function gotoChatPage() {
    router.navigate(`/chat/${props.chatHead.target_user_id}`);
  }

  return (
    <Card style={chatStyles.default} onPress={gotoChatPage}>
      <Card.Title
        title={`    ${props.chatHead?.target_user?.firstname} ${props.chatHead?.target_user?.lastname}`}
        subtitle={`     ${props.chatHead?.last_chat?.message}`}
        left={() => <Avatar.Icon size={50} icon="message" />}
        titleVariant="titleLarge"
      />
    </Card>
  );
};

export const chatStyles = StyleSheet.create({
  //basic
  default: {
    marginTop: "5%",
    marginHorizontal: "1%",
  },
});
