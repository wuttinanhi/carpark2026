import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { formatBangkokDateTime, type ChatMessage } from "@carpark/shared";

export interface ChatBubbleProps {
  message: ChatMessage;
  isOwn: boolean;
}

/**
 * Renders a single direct chat message bubble aligned by sender ownership.
 * @param props Chat message payload and whether it was sent by the current admin.
 */
export function ChatBubble({ message, isOwn }: ChatBubbleProps) {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: isOwn ? "flex-end" : "flex-start",
      }}
    >
      <Paper
        variant={isOwn ? "elevation" : "outlined"}
        elevation={0}
        sx={{
          maxWidth: { xs: "85%", sm: "70%" },
          px: 1.75,
          py: 1,
          borderRadius: 2,
          bgcolor: isOwn ? "primary.main" : "background.paper",
          color: isOwn ? "primary.contrastText" : "text.primary",
        }}
      >
        <Typography
          variant="body2"
          sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}
        >
          {message.message}
        </Typography>
        <Typography
          variant="caption"
          sx={{
            display: "block",
            mt: 0.5,
            textAlign: "right",
            opacity: isOwn ? 0.8 : 0.7,
            color: isOwn ? "inherit" : "text.secondary",
          }}
        >
          {formatBangkokDateTime(message.send_date)}
        </Typography>
      </Paper>
    </Box>
  );
}
