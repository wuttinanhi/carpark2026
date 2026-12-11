import ChatOutlinedIcon from "@mui/icons-material/ChatOutlined";
import SendIcon from "@mui/icons-material/Send";
import Box from "@mui/material/Box";
import Chip, { type ChipProps } from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ChatSocketClient,
  ChatSocketStatus,
  extractApiErrorMessage,
  SortDirection,
  type ChatMessage,
  type UserShareable,
} from "@carpark/shared";
import { useAdminAuth } from "../../contexts/AdminAuthContext";
import { useNotification } from "../../contexts/NotificationContext";
import { useServices } from "../../contexts/ServiceContext";
import { BrowserTokenStorage } from "../../services/browser-token-storage";
import { ChatBubble } from "./ChatBubble";

const MESSAGE_HISTORY_LIMIT = 50;

const SOCKET_STATUS_DISPLAY: Record<
  ChatSocketStatus,
  { label: string; color: ChipProps["color"] }
> = {
  [ChatSocketStatus.CONNECTED]: { label: "Connected", color: "success" },
  [ChatSocketStatus.CONNECTING]: { label: "Connecting", color: "info" },
  [ChatSocketStatus.RECONNECTING]: { label: "Reconnecting", color: "warning" },
  [ChatSocketStatus.DISCONNECTED]: { label: "Disconnected", color: "default" },
};

export interface ChatBoxProps {
  selectedUser: UserShareable | null;
  onMessageReceived: (message: ChatMessage) => void;
}

function isMessageForConversation(
  message: ChatMessage,
  currentUserId: number,
  peerUserId: number,
): boolean {
  return (
    (message.from_user_id === currentUserId &&
      message.to_user_id === peerUserId) ||
    (message.from_user_id === peerUserId &&
      message.to_user_id === currentUserId)
  );
}

/**
 * Right-hand real-time chat thread pane backed by REST message history and ChatSocketClient.
 * @param props Active peer user and callback invoked when messages arrive.
 */
export function ChatBox({ selectedUser, onMessageReceived }: ChatBoxProps) {
  const { services, apiUrl } = useServices();
  const { user: currentUser } = useAdminAuth();
  const { showError } = useNotification();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loadedUserId, setLoadedUserId] = useState<number | null>(null);
  const [socketStatus, setSocketStatus] = useState<ChatSocketStatus>(
    ChatSocketStatus.DISCONNECTED,
  );
  const [draft, setDraft] = useState("");

  const socketClientRef = useRef<ChatSocketClient | null>(null);
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);
  const activePeerIdRef = useRef<number | null>(selectedUser?.id ?? null);
  const currentUserIdRef = useRef<number | null>(currentUser?.id ?? null);
  const onMessageReceivedRef = useRef(onMessageReceived);

  useEffect(() => {
    activePeerIdRef.current = selectedUser?.id ?? null;
  }, [selectedUser]);

  useEffect(() => {
    currentUserIdRef.current = currentUser?.id ?? null;
  }, [currentUser]);

  useEffect(() => {
    onMessageReceivedRef.current = onMessageReceived;
  }, [onMessageReceived]);

  useEffect(() => {
    const tokenStorage = new BrowserTokenStorage();
    const client = new ChatSocketClient({
      baseUrl: apiUrl,
      getAccessToken: () => tokenStorage.getTokens()?.access ?? null,
    });
    socketClientRef.current = client;

    const unsubscribeStatus = client.onStatusChange((nextStatus) => {
      setSocketStatus(nextStatus);
    });

    const unsubscribeError = client.onError((errorText) => {
      showError(errorText);
    });

    const unsubscribeMessage = client.onMessage((incoming) => {
      onMessageReceivedRef.current(incoming);
      const activePeerId = activePeerIdRef.current;
      const myUserId = currentUserIdRef.current;
      if (
        activePeerId === null ||
        myUserId === null ||
        !isMessageForConversation(incoming, myUserId, activePeerId)
      ) {
        return;
      }

      setMessages((prev) =>
        prev.some((existing) => existing.id === incoming.id)
          ? prev
          : [...prev, incoming],
      );
    });

    void client.connect();

    return () => {
      unsubscribeStatus();
      unsubscribeError();
      unsubscribeMessage();
      client.disconnect();
      socketClientRef.current = null;
    };
  }, [apiUrl, showError]);

  useEffect(() => {
    if (!selectedUser) {
      return;
    }

    let active = true;
    const targetUserId = selectedUser.id;

    services.chat
      .listMessages({
        page: 1,
        limit: MESSAGE_HISTORY_LIMIT,
        order_by: "id",
        sort_by: SortDirection.ASC,
        to_user_id: targetUserId,
      })
      .then((result) => {
        if (active) {
          setMessages(result.data);
          setLoadedUserId(targetUserId);
        }
      })
      .catch((error) => {
        if (active) {
          showError(
            extractApiErrorMessage(error, "Failed to load chat history."),
          );
          setLoadedUserId(targetUserId);
        }
      })
      .finally(() => {
        if (active) {
          setLoadingHistory(false);
        }
      });

    return () => {
      active = false;
    };
  }, [services, selectedUser, showError]);

  useEffect(() => {
    bottomAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, selectedUser?.id]);

  const isLoadingSelected =
    selectedUser !== null &&
    (loadingHistory || loadedUserId !== selectedUser.id);
  const visibleMessages =
    selectedUser !== null && loadedUserId === selectedUser.id ? messages : [];

  function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedUser) {
      return;
    }
    const trimmed = draft.trim();
    if (!trimmed) {
      return;
    }

    const client = socketClientRef.current;
    if (!client) {
      showError("Chat connection is not initialized.");
      return;
    }

    try {
      client.sendMessage(selectedUser.id, trimmed);
      setDraft("");
    } catch (error) {
      showError(extractApiErrorMessage(error, "Failed to send message."));
    }
  }

  const statusMeta = SOCKET_STATUS_DISPLAY[socketStatus];
  const displayName = selectedUser
    ? `${selectedUser.firstname} ${selectedUser.lastname}`.trim() ||
      selectedUser.username
    : "";

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        minHeight: 0,
      }}
    >
      <Stack
        direction="row"
        sx={{
          px: 2.5,
          py: 1.5,
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" noWrap sx={{ fontWeight: 600 }}>
            {selectedUser ? displayName : "Live Support Chat"}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap>
            {selectedUser
              ? `${selectedUser.username} - ${selectedUser.email}`
              : "Select a conversation from the left pane"}
          </Typography>
        </Box>
        <Chip
          size="small"
          label={statusMeta.label}
          color={statusMeta.color}
          variant={
            socketStatus === ChatSocketStatus.CONNECTED ? "filled" : "outlined"
          }
        />
      </Stack>
      <Divider />

      {!selectedUser ? (
        <Box
          sx={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            p: 4,
            textAlign: "center",
            bgcolor: "background.default",
          }}
        >
          <ChatOutlinedIcon
            color="disabled"
            sx={{ fontSize: 48, mb: 1 }}
          />
          <Typography variant="body1" color="text.secondary">
            Choose a user conversation to view messages and reply in real time.
          </Typography>
        </Box>
      ) : (
        <>
          <Box
            sx={{
              flex: 1,
              overflowY: "auto",
              p: 2.5,
              bgcolor: "background.default",
            }}
          >
            {isLoadingSelected ? (
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  height: "100%",
                }}
              >
                <CircularProgress size={28} />
              </Box>
            ) : visibleMessages.length === 0 ? (
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  height: "100%",
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  No messages in this conversation yet.
                </Typography>
              </Box>
            ) : (
              <Stack spacing={1.5}>
                {visibleMessages.map((msg) => (
                  <ChatBubble
                    key={msg.id}
                    message={msg}
                    isOwn={msg.from_user_id === currentUser?.id}
                  />
                ))}
                <div ref={bottomAnchorRef} />
              </Stack>
            )}
          </Box>

          <Divider />
          <Box
            component="form"
            onSubmit={handleSend}
            sx={{
              p: 1.5,
              display: "flex",
              alignItems: "center",
              gap: 1,
              bgcolor: "background.paper",
            }}
          >
            <TextField
              size="small"
              fullWidth
              placeholder={`Message ${displayName}...`}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              disabled={socketStatus !== ChatSocketStatus.CONNECTED}
            />
            <IconButton
              type="submit"
              color="primary"
              aria-label="Send message"
              disabled={
                socketStatus !== ChatSocketStatus.CONNECTED ||
                draft.trim().length === 0
              }
            >
              <SendIcon />
            </IconButton>
          </Box>
        </>
      )}
    </Box>
  );
}
