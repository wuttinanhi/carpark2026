import type { ChatSocketEventType } from "../enums/chat-socket-event.enum.js";
import type { PaginationOptions } from "./pagination.js";
import type { UserShareable } from "./user.js";

/**
 * Single direct chat message between two users.
 */
export interface ChatMessage {
  id: number;
  from_user_id: number;
  to_user_id: number;
  message: string;
  send_date: string;
}

/**
 * Conversation summary entry for a user's chat inbox.
 */
export interface ChatHead {
  id: number;
  user_id: number;
  target_user_id: number;
  last_update_date: string;
  target_user: UserShareable;
  last_chat: ChatMessage | null;
}

/**
 * Paginated query parameters for fetching messages with a specific peer.
 */
export interface ChatMessagesQuery extends PaginationOptions {
  to_user_id: number;
}

/**
 * Outbound WebSocket payload sent by a client to deliver a chat message.
 */
export interface ChatSocketOutbound {
  type: ChatSocketEventType.CHAT_SEND;
  to_user_id: number;
  message: string;
}

/**
 * Inbound WebSocket event carrying a delivered chat message.
 */
export interface ChatSocketReceiveEvent {
  type: ChatSocketEventType.CHAT_RECEIVE;
  message: ChatMessage;
}

/**
 * Inbound WebSocket event reporting a chat processing or validation error.
 */
export interface ChatSocketErrorEvent {
  type: ChatSocketEventType.CHAT_ERROR;
  error: string;
}

/**
 * Union of inbound WebSocket event payloads emitted by the chat server.
 */
export type ChatSocketInbound = ChatSocketReceiveEvent | ChatSocketErrorEvent;
