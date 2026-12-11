import type {
  IChat,
  IChatHead,
  IUserFull,
  IUserSharable,
} from "car-parking-reservation-library";
import { BaseService } from "car-parking-reservation-library";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { Button, Card, Form, Stack } from "react-bootstrap";
import { io, type Socket } from "socket.io-client";
import { ServiceContext } from "../services/service.context";
import { ChatBubble } from "./ChatBubble";

export interface ChatBoxProps {
  chatHead: IChatHead;
}

export function ChatBox({ chatHead }: ChatBoxProps) {
  const serviceContext = useContext(ServiceContext);

  const scrollViewRef = useRef<HTMLDivElement>(null);

  const [_isConnected, setIsConnected] = useState(false);
  const [_isLogin, setIsLogin] = useState(false);

  const [chatHistory, setChatHistory] = useState<IChat[]>([]);
  const [chatInput, setChatInput] = useState("");

  const refSocket = useRef<Socket | null>(null);

  const [selfUserDetails, setSelfUserDetails] = useState<IUserFull>();
  const [_targetUserDetails, setTargetUserDetails] = useState<IUserSharable>();

  function webSocketLoginChat() {
    return new Promise<void>((resolve) => {
      console.log("Logging in...");

      if (refSocket.current === null) {
        console.log("webSocketLoginChat: no socket handler!");
        return;
      }

      console.log("socket emit login");

      refSocket.current.emit(
        "login",
        { jwt_token: BaseService.getJWT() },
        (_: unknown) => {
          resolve();
        }
      );
    });
  }

  async function sendChat() {
    console.log("sendChat refSocket.current", refSocket.current);

    if (refSocket.current === null) {
      console.log("sendChat ref socket is null");
      return;
    }

    refSocket.current.emit(
      "chat_send",
      {
        jwt_token: BaseService.getJWT(),
        to_user: chatHead.target_user.id,
        message: chatInput,
      },
      (response: unknown) => {
        console.log("chat_send:", response);
      }
    );

    setChatInput("");
  }

  const loadChat = useCallback(async () => {
    if (refSocket.current === null) {
      console.log("loadChat ref socket is null");
      return;
    }

    console.log("loadChat Loading chat...");

    // start measure time
    const startTime = new Date().getTime();

    // list chat history
    const chatHistoryResult = await serviceContext.chatService.listChatHistory({
      page: 1,
      limit: 50,
      order_by: "id",
      sort_by: "ASC",
      to_user_id: chatHead.target_user.id,
    });

    console.log("loadChat chatHistoryResult start");

    chatHistoryResult.data.forEach((row: unknown) => {
      console.log(row);
    });

    console.log("loadChat chatHistoryResult end");

    setChatHistory(chatHistoryResult.data);

    // end measure time
    const endTime = new Date().getTime();
    console.log("Time taken to load chat: " + (endTime - startTime) + "ms");
    console.log("loadChat socket Chat loaded!");
  }, [chatHead, serviceContext]);

  const loadUserDetails = useCallback(async () => {
    const selfUserResult = await serviceContext.userService.getSelf();
    if (selfUserResult) {
      setSelfUserDetails(selfUserResult);
    }

    const targetUserResult = await serviceContext.userService.get(
      chatHead.target_user.id
    );
    if (targetUserResult) {
      setTargetUserDetails(targetUserResult);
    }
  }, [chatHead, serviceContext]);

  function scrollChatBoxToEnd() {
    if (!scrollViewRef.current) {
      console.log(
        "scrollChatBoxToEnd scrollViewRef.current is not set",
        scrollViewRef.current
      );
      return;
    }

    // scrollViewRef.current.scrollToEnd({ animated: true });

    scrollViewRef.current.scrollTo({
      top: scrollViewRef.current.scrollHeight,
      behavior: "smooth",
    });
  }

  function renderChatBubble() {
    return chatHistory.map((chat) => (
      <ChatBubble
        key={chat.id}
        left={chat.from_user_id !== selfUserDetails?.id}
        text={chat.message}
      />
    ));
  }

  // on loaded
  useEffect(() => {
    console.log("chat connecting...");

    loadUserDetails();

    const socketServer = BaseService.getAPIURL();

    // get port from spliting : and remove last character
    const socketPort = socketServer.split(":")[2];

    console.log("chat socket server URL", socketServer, socketPort);

    refSocket.current = io(socketServer, {
      // transports: ["websocket", "webtransport"],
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
      console.log("socket disconnect", reason);
      console.error("Socket disconnected:", reason);
      refSocket.current = null;

      // Toast.show({
      //   text1: `Disconnected: ${reason}`,
      //   type: "error",
      //   position: "bottom",
      // });
    });

    refSocket.current.on("exception", (err) => {
      console.log("socket exception", err);

      // Toast.show({
      //   text1: `Error: ${err}`,
      //   type: "error",
      //   position: "bottom",
      // });
    });

    refSocket.current.on("login_resp", (resp: any) => {
      console.log("Logged in!");
      console.log("socket login_resp", resp);
      setIsLogin(true);
      loadChat();
    });

    refSocket.current.on("chat_receive", (data: any) => {
      console.log(data);
      setChatHistory((old: any) => [...old, data]);
    });

    refSocket.current.on("error", (resp: any) => {
      console.log("socket error", resp);
    });

    return () => {
      if (refSocket.current) {
        refSocket.current.off("connect");
        refSocket.current.off("disconnect");
        refSocket.current.off("exception");
        refSocket.current.off("chat_receive");
        refSocket.current.off("login_resp");
        refSocket.current.off("error");
        refSocket.current.disconnect();
      }

      setIsConnected(false);
      setIsLogin(false);

      refSocket.current = null;

      console.log("socket Removed listener");
    };
  }, [chatHead, loadChat, loadUserDetails]);

  // on chat history change
  useEffect(() => {
    setTimeout(() => {
      scrollChatBoxToEnd();
    }, 500);
  }, [chatHistory]);

  return (
    <Card style={{ width: "100%" }}>
      <Card.Header>
        {chatHead.target_user.firstname} {chatHead.target_user.lastname} #
        {chatHead.target_user.id}
      </Card.Header>

      <Card.Body>
        <div
          style={{
            height: "25rem",
            overflowY: "scroll",
            marginBottom: "10px",
            border: "1px solid #ccc",
            padding: "10px",
          }}
          ref={scrollViewRef}
        >
          {renderChatBubble()}
        </div>

        <Stack direction="horizontal" gap={3}>
          <Form.Control
            className="me-auto"
            placeholder="Type a message"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                sendChat();
              }
            }}
            autoFocus={true}
          />
          <Button variant="secondary" onClick={sendChat}>
            Send
          </Button>
        </Stack>
      </Card.Body>
    </Card>
  );
}
