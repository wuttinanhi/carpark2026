import RefreshIcon from "@mui/icons-material/Refresh";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemAvatar from "@mui/material/ListItemAvatar";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";
import {
  extractApiErrorMessage,
  formatBangkokDateTime,
  SortDirection,
  type ChatHead,
  type ChatMessage,
  type UserShareable,
} from "@carpark/shared";
import { useNotification } from "../../contexts/NotificationContext";
import { useServices } from "../../contexts/ServiceContext";

const CHAT_HEADS_LIMIT = 100;

export interface ChatHeadListProps {
  selectedUserId: number | null;
  latestMessage: ChatMessage | null;
  onSelectUser: (user: UserShareable) => void;
}

function getInitials(user: UserShareable): string {
  const first = user.firstname.trim().charAt(0);
  const last = user.lastname.trim().charAt(0);
  const combined = `${first}${last}`.toUpperCase();
  if (combined.length > 0) {
    return combined;
  }
  return user.username.trim().slice(0, 2).toUpperCase() || "U";
}

function getDisplayName(user: UserShareable): string {
  const fullName = `${user.firstname} ${user.lastname}`.trim();
  return fullName.length > 0 ? fullName : user.username;
}

/**
 * Left-hand conversation list loading active chat heads and keeping snippets updated.
 * @param props Active target user ID, latest incoming/sent message, and selection handler.
 */
export function ChatHeadList({
  selectedUserId,
  latestMessage,
  onSelectUser,
}: ChatHeadListProps) {
  const { services } = useServices();
  const { showError } = useNotification();

  const [heads, setHeads] = useState<ChatHead[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;

    services.chat
      .listChatHeads({
        page: 1,
        limit: CHAT_HEADS_LIMIT,
        order_by: "last_update_date",
        sort_by: SortDirection.DESC,
      })
      .then((result) => {
        if (active) {
          setHeads(result.data);
        }
      })
      .catch((error) => {
        if (active) {
          showError(
            extractApiErrorMessage(error, "Failed to load conversations."),
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [services, showError, refreshTick]);

  const headsWithLatest = (() => {
    if (!latestMessage) {
      return heads;
    }
    const matchingIndex = heads.findIndex(
      (head) =>
        head.target_user_id === latestMessage.from_user_id ||
        head.target_user_id === latestMessage.to_user_id,
    );
    if (matchingIndex === -1) {
      return heads;
    }
    const existing = heads[matchingIndex];
    if (existing.last_chat?.id === latestMessage.id) {
      return heads;
    }
    const updatedHead: ChatHead = {
      ...existing,
      last_chat: latestMessage,
      last_update_date: latestMessage.send_date,
    };
    return [
      updatedHead,
      ...heads.slice(0, matchingIndex),
      ...heads.slice(matchingIndex + 1),
    ];
  })();

  function handleRefresh() {
    setLoading(true);
    setRefreshTick((prev) => prev + 1);
  }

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
          px: 2,
          py: 1.5,
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Conversations
        </Typography>
        <Tooltip title="Refresh conversations">
          <span>
            <IconButton
              size="small"
              aria-label="Refresh conversations"
              onClick={handleRefresh}
              disabled={loading}
            >
              <RefreshIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>
      <Divider />

      {loading && headsWithLatest.length === 0 ? (
        <Box
          sx={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            p: 4,
          }}
        >
          <CircularProgress size={28} />
        </Box>
      ) : headsWithLatest.length === 0 ? (
        <Box sx={{ p: 3, textAlign: "center" }}>
          <Typography variant="body2" color="text.secondary">
            No conversations yet.
          </Typography>
        </Box>
      ) : (
        <List disablePadding sx={{ flex: 1, overflowY: "auto" }}>
          {headsWithLatest.map((head) => {
            const isSelected = head.target_user_id === selectedUserId;
            return (
              <ListItem key={head.id} disablePadding divider>
                <ListItemButton
                  selected={isSelected}
                  onClick={() => onSelectUser(head.target_user)}
                  sx={{ py: 1.5, px: 2 }}
                >
                  <ListItemAvatar>
                    <Avatar
                      sx={{
                        bgcolor: isSelected ? "primary.main" : "secondary.main",
                      }}
                    >
                      {getInitials(head.target_user)}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{
                          justifyContent: "space-between",
                          alignItems: "baseline",
                        }}
                      >
                        <Typography
                          variant="body2"
                          noWrap
                          sx={{ fontWeight: 600 }}
                        >
                          {getDisplayName(head.target_user)}
                        </Typography>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ flexShrink: 0 }}
                        >
                          {formatBangkokDateTime(head.last_update_date)}
                        </Typography>
                      </Stack>
                    }
                    secondary={
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        noWrap
                        sx={{ display: "block", mt: 0.25 }}
                      >
                        {head.last_chat?.message ?? "No messages yet"}
                      </Typography>
                    }
                    slotProps={{
                      primary: { component: "div" },
                      secondary: { component: "div" },
                    }}
                  />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      )}
    </Box>
  );
}
