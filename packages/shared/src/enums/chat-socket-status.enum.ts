/**
 * Connection lifecycle states for the chat WebSocket client.
 */
export enum ChatSocketStatus {
  DISCONNECTED = "DISCONNECTED",
  CONNECTING = "CONNECTING",
  CONNECTED = "CONNECTED",
  RECONNECTING = "RECONNECTING",
}
