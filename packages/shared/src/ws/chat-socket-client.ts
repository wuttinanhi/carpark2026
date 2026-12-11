import { ChatSocketEventType } from "../enums/chat-socket-event.enum.js";
import { ChatSocketStatus } from "../enums/chat-socket-status.enum.js";
import type { ChatMessage, ChatSocketOutbound } from "../types/chat.js";

const WS_OPEN_STATE = 1;
const DEFAULT_RECONNECT_BASE_DELAY_MS = 1000;
const DEFAULT_RECONNECT_MAX_DELAY_MS = 30000;

/**
 * Minimal WebSocket contract compatible with Browser, React Native, and test mocks.
 */
export interface WebSocketLike {
  readonly readyState: number;
  onopen: ((event: unknown) => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onclose: ((event: unknown) => void) | null;
  send(data: string): void;
  close(code?: number, reason?: string): void;
}

/**
 * Configuration options for ChatSocketClient.
 */
export interface ChatSocketClientOptions {
  baseUrl: string | (() => string);
  getAccessToken: () => Promise<string | null> | string | null;
  webSocketFactory?: (url: string) => WebSocketLike;
  reconnectBaseDelayMs?: number;
  reconnectMaxDelayMs?: number;
  maxReconnectAttempts?: number;
  autoReconnect?: boolean;
}

export type ChatMessageListener = (message: ChatMessage) => void;
export type ChatErrorListener = (error: string) => void;
export type ChatStatusListener = (status: ChatSocketStatus) => void;

/**
 * Converts an HTTP/HTTPS or WS/WSS API base URL into a `/ws/chat/?token=...` URL.
 * @param baseUrl Server origin or API base URL.
 * @param token JWT access token for WebSocket authentication.
 */
export function buildChatWebSocketUrl(baseUrl: string, token: string): string {
  const parsed = new URL(baseUrl);
  if (parsed.protocol === "http:") {
    parsed.protocol = "ws:";
  } else if (parsed.protocol === "https:") {
    parsed.protocol = "wss:";
  }

  let cleanPath = parsed.pathname.replace(/\/+$/, "");
  if (cleanPath.endsWith("/api/v1")) {
    cleanPath = cleanPath.slice(0, -"/api/v1".length);
  }
  parsed.pathname = `${cleanPath}/ws/chat/`;
  parsed.search = "";
  parsed.searchParams.set("token", token);
  return parsed.toString();
}

function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== "object") {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "number" &&
    typeof record.from_user_id === "number" &&
    typeof record.to_user_id === "number" &&
    typeof record.message === "string" &&
    typeof record.send_date === "string"
  );
}

function extractInboundMessage(payload: Record<string, unknown>): ChatMessage | null {
  if (isChatMessage(payload.message)) {
    return payload.message;
  }
  if (isChatMessage(payload.data)) {
    return payload.data;
  }
  if (isChatMessage(payload)) {
    return payload;
  }
  return null;
}

function createDefaultWebSocket(url: string): WebSocketLike {
  const socket = new WebSocket(url);
  const wrapper: WebSocketLike = {
    get readyState(): number {
      return socket.readyState;
    },
    onopen: null,
    onmessage: null,
    onerror: null,
    onclose: null,
    send(data: string): void {
      socket.send(data);
    },
    close(code?: number, reason?: string): void {
      socket.close(code, reason);
    },
  };
  socket.onopen = (event) => wrapper.onopen?.(event);
  socket.onmessage = (event) => wrapper.onmessage?.({ data: event.data });
  socket.onerror = (event) => wrapper.onerror?.(event);
  socket.onclose = (event) => wrapper.onclose?.(event);
  return wrapper;
}

/**
 * Native WebSocket client for real-time carpark chat with exponential-backoff
 * reconnection and typed event listeners.
 */
export class ChatSocketClient {
  private readonly options: ChatSocketClientOptions;
  private socket: WebSocketLike | null = null;
  private status: ChatSocketStatus = ChatSocketStatus.DISCONNECTED;
  private manualDisconnect = false;
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly messageListeners = new Set<ChatMessageListener>();
  private readonly errorListeners = new Set<ChatErrorListener>();
  private readonly statusListeners = new Set<ChatStatusListener>();

  /**
   * Creates a ChatSocketClient for the specified server URL and token provider.
   * @param options WebSocket connection and reconnect settings.
   */
  constructor(options: ChatSocketClientOptions) {
    this.options = options;
  }

  /**
   * Returns the current socket connection status.
   */
  public getStatus(): ChatSocketStatus {
    return this.status;
  }

  /**
   * Opens an authenticated WebSocket connection if not already connected.
   */
  public async connect(): Promise<void> {
    if (
      this.status === ChatSocketStatus.CONNECTED ||
      this.status === ChatSocketStatus.CONNECTING
    ) {
      return;
    }

    this.clearReconnectTimer();
    this.manualDisconnect = false;
    this.setStatus(ChatSocketStatus.CONNECTING);

    const token = await this.options.getAccessToken();
    if (this.manualDisconnect) {
      this.setStatus(ChatSocketStatus.DISCONNECTED);
      return;
    }

    if (!token) {
      this.setStatus(ChatSocketStatus.DISCONNECTED);
      this.emitError("Authentication token is required to connect to chat");
      return;
    }

    const rawBaseUrl =
      typeof this.options.baseUrl === "function"
        ? this.options.baseUrl()
        : this.options.baseUrl;
    const wsUrl = buildChatWebSocketUrl(rawBaseUrl, token);

    const factory = this.options.webSocketFactory ?? createDefaultWebSocket;
    const socket = factory(wsUrl);
    this.socket = socket;

    socket.onopen = () => {
      if (this.socket !== socket) {
        return;
      }
      this.reconnectAttempts = 0;
      this.setStatus(ChatSocketStatus.CONNECTED);
    };

    socket.onmessage = (event: { data: unknown }) => {
      if (this.socket !== socket) {
        return;
      }
      this.handleRawMessage(event.data);
    };

    socket.onerror = () => {
      if (this.socket !== socket) {
        return;
      }
      this.emitError("WebSocket connection error");
    };

    socket.onclose = () => {
      if (this.socket !== socket) {
        return;
      }
      this.socket = null;
      this.handleSocketClose();
    };
  }

  /**
   * Sends a direct chat message over the active WebSocket connection.
   * @param toUserId Recipient user ID.
   * @param message Message body text.
   */
  public sendMessage(toUserId: number, message: string): void {
    if (!this.socket || this.socket.readyState !== WS_OPEN_STATE) {
      throw new Error("Chat WebSocket is not connected");
    }
    if (message.trim().length === 0) {
      throw new Error("Chat message cannot be empty");
    }

    const payload: ChatSocketOutbound = {
      type: ChatSocketEventType.CHAT_SEND,
      to_user_id: toUserId,
      message,
    };
    this.socket.send(JSON.stringify(payload));
  }

  /**
   * Closes the active connection and cancels any scheduled reconnect attempts.
   */
  public disconnect(): void {
    this.manualDisconnect = true;
    this.clearReconnectTimer();
    const activeSocket = this.socket;
    this.socket = null;
    if (activeSocket) {
      activeSocket.close();
    }
    this.setStatus(ChatSocketStatus.DISCONNECTED);
  }

  /**
   * Subscribes to incoming chat messages. Returns an unsubscribe callback.
   * @param listener Callback invoked with each delivered ChatMessage.
   */
  public onMessage(listener: ChatMessageListener): () => void {
    this.messageListeners.add(listener);
    return () => {
      this.messageListeners.delete(listener);
    };
  }

  /**
   * Subscribes to socket and server chat errors. Returns an unsubscribe callback.
   * @param listener Callback invoked with each error message.
   */
  public onError(listener: ChatErrorListener): () => void {
    this.errorListeners.add(listener);
    return () => {
      this.errorListeners.delete(listener);
    };
  }

  /**
   * Subscribes to connection status transitions. Returns an unsubscribe callback.
   * @param listener Callback invoked whenever status changes.
   */
  public onStatusChange(listener: ChatStatusListener): () => void {
    this.statusListeners.add(listener);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  private handleRawMessage(rawData: unknown): void {
    if (typeof rawData !== "string") {
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawData) as unknown;
    } catch {
      this.emitError("Received malformed WebSocket message");
      return;
    }

    if (!parsed || typeof parsed !== "object") {
      return;
    }

    const payload = parsed as Record<string, unknown>;
    if (payload.type === ChatSocketEventType.CHAT_RECEIVE) {
      const message = extractInboundMessage(payload);
      if (message) {
        for (const listener of this.messageListeners) {
          listener(message);
        }
      }
      return;
    }

    if (payload.type === ChatSocketEventType.CHAT_ERROR) {
      const errorText =
        typeof payload.error === "string"
          ? payload.error
          : "Chat socket error";
      this.emitError(errorText);
    }
  }

  private handleSocketClose(): void {
    const autoReconnect = this.options.autoReconnect ?? true;
    const maxAttempts = this.options.maxReconnectAttempts ?? Infinity;

    if (
      this.manualDisconnect ||
      !autoReconnect ||
      this.reconnectAttempts >= maxAttempts
    ) {
      this.setStatus(ChatSocketStatus.DISCONNECTED);
      return;
    }

    const baseDelay =
      this.options.reconnectBaseDelayMs ?? DEFAULT_RECONNECT_BASE_DELAY_MS;
    const maxDelay =
      this.options.reconnectMaxDelayMs ?? DEFAULT_RECONNECT_MAX_DELAY_MS;
    const delay = Math.min(maxDelay, baseDelay * 2 ** this.reconnectAttempts);

    this.reconnectAttempts += 1;
    this.setStatus(ChatSocketStatus.RECONNECTING);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      void this.connect();
    }, delay);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private setStatus(nextStatus: ChatSocketStatus): void {
    if (this.status === nextStatus) {
      return;
    }
    this.status = nextStatus;
    for (const listener of this.statusListeners) {
      listener(nextStatus);
    }
  }

  private emitError(message: string): void {
    for (const listener of this.errorListeners) {
      listener(message);
    }
  }
}
