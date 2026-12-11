import { ChatBubble } from "@/components/chat/ChatBubble";
import { ServiceContext } from "@/contexts/service.context";
import {
  BaseService,
  IChat,
  IChatHead,
  IUserFull,
  IUserSharable,
} from "car-parking-reservation-library";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useContext } from "react";
import { KeyboardAvoidingView, Linking, ScrollView, View } from "react-native";
import { Appbar, Button, TextInput } from "react-native-paper";
import Toast from "react-native-toast-message";
import { io, Socket } from "socket.io-client";

export interface IChatPageProps {
  chatHeadRecord: IChatHead;
}

export default function ChatScreen() {
  const { userid } = useLocalSearchParams();

  const serviceContext = useContext(ServiceContext);

  const router = useRouter();

  const scrollViewRef = React.useRef<ScrollView>(null);

  const [chatHistory, setChatHistory] = React.useState<IChat[]>();
  const [chatInput, setChatInput] = React.useState("");

  // const [socketHandler, setSocketHandler] = React.useState<Socket | null>(null);

  const refSocket = React.createRef<Socket | null>();
  const [isConnected, setIsConnected] = React.useState(false);
  const [isLogin, setIsLogin] = React.useState(false);

  const [selfUserDetails, setSelfUserDetails] = React.useState<IUserFull>();
  const [targetUserDetails, setTargetUserDetails] =
    React.useState<IUserSharable>();

  function webSocketLoginChat() {
    return new Promise<void>(async (resolve) => {
      console.log("Logging in...");

      if (refSocket.current === null) {
        console.log("webSocketLoginChat: no socket handler!");
        return;
      }

      console.log("socket emit login");

      refSocket.current.emit(
        "login",
        { jwt_token: await BaseService.getJWT() },
        (val: any) => {
          resolve();
        }
      );
    });
  }

  async function sendChat() {
    if (!refSocket.current) {
      return;
    }

    refSocket.current.emit(
      "chat_send",
      {
        jwt_token: await BaseService.getJWT(),
        to_user: userid,
        message: chatInput,
      },
      (response: any) => {
        console.log("chat_send:", response);
      }
    );

    setChatInput("");
  }

  async function loadChat() {
    if (refSocket.current === null) {
      console.log("loadChat ref socket is null");
      return;
    }

    console.log("socket Loading chat...");

    // start measure time
    const startTime = new Date().getTime();

    // list chat history
    let chatHistoryResult = await serviceContext.chatService.listChatHistory({
      page: 1,
      limit: 50,
      order_by: "id",
      sort_by: "ASC",
      to_user_id: parseInt(userid as string),
    });

    console.log("chatHistoryResult start");
    chatHistoryResult.data.forEach((element: unknown) => {
      console.log(element);
    });
    console.log("chatHistoryResult end");

    setChatHistory(chatHistoryResult.data);

    // end measure time
    const endTime = new Date().getTime();
    console.log("Time taken to load chat: " + (endTime - startTime) + "ms");
    console.log("socket Chat loaded!");
  }

  async function loadUserDetails() {
    const selfUserResult = await serviceContext.userService.getSelf();
    if (selfUserResult) {
      setSelfUserDetails(selfUserResult);
    }

    const targetUserResult = await serviceContext.userService.get(
      Number(userid as unknown)
    );
    if (targetUserResult) {
      setTargetUserDetails(targetUserResult);
    }
  }

  function onBackPress() {
    router.navigate("/loggedin/(tabs)/chat");
  }

  function scrollChatBoxToEnd() {
    if (!scrollViewRef.current) {
      return;
    }
    scrollViewRef.current.scrollToEnd({ animated: true });
  }

  function renderChatBubble() {
    const result: any = [];

    if (!chatHistory) {
      return result;
    }

    for (const record of chatHistory) {
      result.push(
        <ChatBubble
          key={record.id}
          left={record.from_user_id !== selfUserDetails?.id}
          text={record.message}
        />
      );
    }

    return result;
  }

  // on loaded
  React.useEffect(() => {
    console.log("chat connecting...");

    console.log("chat useLocalSearchParams->userid", userid);

    loadUserDetails();

    const socketServer = BaseService.getAPIURL();

    // get port from spliting : and remove last character
    const socketPort = socketServer.split(":")[2].slice(0, -1);

    console.log("chat socketServer", socketServer, socketPort);

    refSocket.current = io(socketServer, {
      transports: ["websocket", "webtransport"],
      // port: socketPort,
      timeout: 10_000,
      ackTimeout: 10_000,
      requestTimeout: 10_000,
      reconnectionDelay: 1000,
      autoConnect: false,
      forceNew: true,
      reconnection: false,
      // retries: 10,
      // reconnectionAttempts: 10,
      // reconnectionDelayMax: 1000,
    });

    console.log("socket waiting for connect...");
    refSocket.current.connect();

    refSocket.current.on("connect", () => {
      setIsConnected(true);
      console.log("socket connected");
      webSocketLoginChat();
    });

    refSocket.current.on("disconnect", (reason: any) => {
      setIsConnected(false);
      console.log("disconnect", reason);
      refSocket.current = null;

      Toast.show({
        text1: `Disconnected: ${reason}`,
        type: "error",
        position: "top",
      });
    });

    refSocket.current.on("exception", (err) => {
      console.log(err);

      Toast.show({
        text1: `${JSON.stringify(err)}`,
        type: "error",
        position: "top",
      });
    });

    refSocket.current.on("login_resp", (resp: any) => {
      console.log("Logged in!");
      console.log("login_resp", resp);
      setIsLogin(true);
      loadChat();
    });

    refSocket.current.on("chat_receive", (data: IChat) => {
      console.log(data);
      setChatHistory((old: any) => [...old, data]);
    });

    return () => {
      if (refSocket.current) {
        refSocket.current.off("connect");
        refSocket.current.off("disconnect");
        refSocket.current.off("exception");
        refSocket.current.off("chat_receive");
        refSocket.current.off("login_resp");
        refSocket.current.disconnect();
      }

      setIsConnected(false);
      setIsLogin(false);

      refSocket.current = null;

      console.log("socket Removed listener");
    };
  }, []);

  // on socket connected
  // React.useEffect(() => {
  //   if (!isConnected) {
  //     return;
  //   }

  //   if (!refSocket.current) {
  //     return;
  //   }
  // }, [isConnected]);

  // on socket login
  // React.useEffect(() => {
  //   if (!isLogin) {
  //     return;
  //   }
  // }, [isLogin]);

  // on chat history change
  React.useEffect(() => {
    setTimeout(() => {
      scrollChatBoxToEnd();
    }, 1000);
  }, [chatHistory]);

  if (!userid) {
    return <h1>route [userid] is not set</h1>;
  }

  return (
    <>
      <KeyboardAvoidingView style={{ height: "100%" }}>
        <Appbar.Header>
          <Appbar.BackAction onPress={() => onBackPress()} />

          <Appbar.Content
            title={targetUserDetails ? targetUserDetails?.firstname : "User"}
            // style={style.titleStyle}
            // titleStyle={style.titleStyleInner}
          />

          {targetUserDetails && (
            <Appbar.Action
              icon="phone"
              onPress={() => {
                Linking.openURL(`tel:${targetUserDetails.phone_number}`);
              }}
            />
          )}
        </Appbar.Header>

        <View style={{ flex: 1, flexDirection: "column" }}>
          <ScrollView
            ref={scrollViewRef}
            style={{
              flex: 0.8,
              paddingVertical: "0%",
              height: "100%",
              paddingHorizontal: "5%",
              marginBottom: "2%",
            }}
          >
            {renderChatBubble()}
          </ScrollView>

          <View
            style={{
              flex: 0.2,
              flexDirection: "column",
              paddingHorizontal: "5%",
              // justifyContent: "center",
              // alignContent: "center",
            }}
          >
            <TextInput
              value={chatInput}
              onChangeText={(text) => setChatInput(text)}
              onSubmitEditing={() => {}}
              style={{ backgroundColor: "white" }}
              placeholder="Message..."
            />

            <Button
              mode="contained"
              onPress={sendChat}
              style={{ marginTop: "3%" }}
            >
              Send
            </Button>
          </View>
        </View>

        <StatusBar style="auto" />
      </KeyboardAvoidingView>

      <Toast />
    </>
  );
}
