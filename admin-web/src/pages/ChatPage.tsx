import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useCallback, useState } from "react";
import type { ChatMessage, UserShareable } from "@carpark/shared";
import { ChatBox } from "../components/chat/ChatBox";
import { ChatHeadList } from "../components/chat/ChatHeadList";

/**
 * Administrator real-time support chat page with conversation list and live thread view.
 */
export function ChatPage() {
  const [selectedUser, setSelectedUser] = useState<UserShareable | null>(null);
  const [latestMessage, setLatestMessage] = useState<ChatMessage | null>(null);

  const handleMessageReceived = useCallback((message: ChatMessage) => {
    setLatestMessage(message);
  }, []);

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5">Live Chat</Typography>
        <Typography variant="body2" color="text.secondary">
          Communicate with drivers in real time over WebSockets.
        </Typography>
      </Box>

      <Paper
        variant="outlined"
        sx={{
          overflow: "hidden",
          height: { xs: "auto", md: "calc(100vh - 200px)" },
          minHeight: 520,
        }}
      >
        <Grid container sx={{ height: "100%" }}>
          <Grid
            size={{ xs: 12, md: 4 }}
            sx={{
              height: { xs: 280, md: "100%" },
              borderRight: { md: "1px solid" },
              borderBottom: { xs: "1px solid", md: "none" },
              borderColor: { xs: "divider", md: "divider" },
            }}
          >
            <ChatHeadList
              selectedUserId={selectedUser?.id ?? null}
              latestMessage={latestMessage}
              onSelectUser={setSelectedUser}
            />
          </Grid>
          <Grid
            size={{ xs: 12, md: 8 }}
            sx={{ height: { xs: 440, md: "100%" } }}
          >
            <ChatBox
              selectedUser={selectedUser}
              onMessageReceived={handleMessageReceived}
            />
          </Grid>
        </Grid>
      </Paper>
    </Stack>
  );
}
