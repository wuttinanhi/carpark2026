/**
 * Event types exchanged over the chat WebSocket connection.
 */
export enum ChatSocketEventType {
  CHAT_SEND = "chat.send",
  CHAT_RECEIVE = "chat.receive",
  CHAT_ERROR = "chat.error",
}
