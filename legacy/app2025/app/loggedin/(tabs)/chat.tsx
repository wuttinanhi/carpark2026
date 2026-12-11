import { ChatHeadRecord } from "@/components/chat/ChatHeadRecord";
import { HeaderBanner } from "@/components/commons/HeaderBanner";
import {
  PaginationView,
  PaginationViewRefHandle,
} from "@/components/pagination/PaginationView";
import { ServiceContext } from "@/contexts/service.context";
import { defaultStyles } from "@/styles/default.style";
import { router, useFocusEffect } from "expo-router";
import React, { useContext } from "react";
import { View } from "react-native";
import { Button } from "react-native-paper";

export default function ChatListScreen() {
  const serviceContext = useContext(ServiceContext);
  const paginationRef = React.useRef<PaginationViewRefHandle>(null);

  // const [dataList, setDataList] = React.useState<IChatHead[]>();

  // async function fetchChatHeads() {
  //   const result = await serviceContext.chatService.listChatHead({
  //     page: 1,
  //     limit: 100,
  //     order_by: "last_update_date",
  //     sort_by: "DESC",
  //   });

  //   console.log("===== chat heads =====");
  //   result.data.forEach((v) => console.log(v));
  //   console.log("======================");

  //   // console.log("last chat", result.data[0].last_chat);

  //   setDataList(result.data);
  // }

  // function renderChatList() {
  //   if (!dataList) {
  //     return;
  //   }

  //   return dataList.map((record) => {
  //     return <ChatHeadRecord chatHead={record} key={record.id} />;
  //   });
  // }

  function chatWithAdmin() {
    router.navigate(`/chat/1`);
  }

  // React.useEffect(() => {
  //   fetchChatHeads();
  // }, []);

  useFocusEffect(() => {
    // const intervalHandler = setInterval(() => {
    //   // Refresh Pagination View if page == 1
    //   if (
    //     paginationRef.current &&
    //     paginationRef.current?.getCurrentPage() <= 1
    //   ) {
    //     paginationRef.current?.refresh();
    //   }
    // }, 2000);

    console.log("ChatListScreen Focus");
    paginationRef.current?.refresh();

    return () => {
      console.log("ChatListScreen UnFocus");
      // clearInterval(intervalHandler);
    };
  });

  return (
    <View style={defaultStyles.main}>
      <HeaderBanner headerText="Chat" />

      <View style={defaultStyles.mb05}>
        <Button mode="contained" onPress={chatWithAdmin}>
          Chat With Admin
        </Button>
      </View>

      {/* <ScrollView>{renderChatList()}</ScrollView> */}

      <PaginationView
        defaultPaginationOptions={{
          page: 1,
          limit: 10,
          order_by: "last_update_date",
          sort_by: "DESC",
        }}
        fetchFn={(opts) => serviceContext.chatService.listChatHead(opts)}
        renderRowFn={(v) => {
          return <ChatHeadRecord chatHead={v} key={v.id} />;
        }}
        ref={paginationRef}
      />
    </View>
  );
}
