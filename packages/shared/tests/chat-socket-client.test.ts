import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ChatSocketClient,
  ChatSocketEventType,
  ChatSocketStatus,
  buildChatWebSocketUrl,
  type ChatMessage,
  type WebSocketLike,
} from "../src/index.js";

class MockWebSocket implements WebSocketLike {
  public readyState = 0;
  public onopen: ((event: unknown) => void) | null = null;
  public onmessage: ((event: { data: unknown }) => void) | null = null;
  public onerror: ((event: unknown) => void) | null = null;
  public onclose: ((event: unknown) => void) | null = null;
  public readonly sentPayloads: string[] = [];
  public readonly url: string;

  constructor(url: string) {
    this.url = url;
  }

  public send(data: string): void {
    this.sentPayloads.push(data);
  }

  public close(): void {
    this.readyState = 3;
    this.onclose?.({});
  }

  public triggerOpen(): void {
    this.readyState = 1;
    this.onopen?.({});
  }

  public triggerMessage(payload: unknown): void {
    this.onmessage?.({ data: JSON.stringify(payload) });
  }

  public triggerClose(): void {
    this.readyState = 3;
    this.onclose?.({});
  }
}

describe("ChatSocketClient", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("builds ws/wss URLs with token query parameter", () => {
    expect(buildChatWebSocketUrl("http://localhost:8080", "tok-1")).toBe(
      "ws://localhost:8080/ws/chat/?token=tok-1",
    );
    expect(buildChatWebSocketUrl("https://park.example.com/api/v1/", "tok-2")).toBe(
      "wss://park.example.com/ws/chat/?token=tok-2",
    );
  });

  it("connects, sends chat.send payloads, and dispatches chat.receive and chat.error", async () => {
    const sockets: MockWebSocket[] = [];
    const client = new ChatSocketClient({
      baseUrl: () => "http://localhost:8080",
      getAccessToken: () => "jwt-token",
      webSocketFactory: (url) => {
        const ws = new MockWebSocket(url);
        sockets.push(ws);
        return ws;
      },
    });

    const statuses: ChatSocketStatus[] = [];
    const messages: ChatMessage[] = [];
    const errors: string[] = [];

    const unsubStatus = client.onStatusChange((s) => statuses.push(s));
    const unsubMsg = client.onMessage((m) => messages.push(m));
    const unsubErr = client.onError((e) => errors.push(e));

    await client.connect();
    expect(sockets).toHaveLength(1);
    expect(sockets[0]?.url).toBe("ws://localhost:8080/ws/chat/?token=jwt-token");
    expect(statuses).toEqual([ChatSocketStatus.CONNECTING]);

    sockets[0]?.triggerOpen();
    expect(client.getStatus()).toBe(ChatSocketStatus.CONNECTED);
    expect(statuses).toEqual([
      ChatSocketStatus.CONNECTING,
      ChatSocketStatus.CONNECTED,
    ]);

    client.sendMessage(42, "Hello driver");
    expect(sockets[0]?.sentPayloads).toEqual([
      JSON.stringify({
        type: ChatSocketEventType.CHAT_SEND,
        to_user_id: 42,
        message: "Hello driver",
      }),
    ]);

    const inboundMsg: ChatMessage = {
      id: 100,
      from_user_id: 42,
      to_user_id: 1,
      message: "On my way",
      send_date: "2026-01-01T10:00:00Z",
    };
    sockets[0]?.triggerMessage({
      type: ChatSocketEventType.CHAT_RECEIVE,
      message: inboundMsg,
    });
    expect(messages).toEqual([inboundMsg]);

    sockets[0]?.triggerMessage({
      type: ChatSocketEventType.CHAT_ERROR,
      error: "Recipient not found",
    });
    expect(errors).toEqual(["Recipient not found"]);

    unsubMsg();
    unsubErr();
    unsubStatus();
    sockets[0]?.triggerMessage({
      type: ChatSocketEventType.CHAT_RECEIVE,
      message: inboundMsg,
    });
    expect(messages).toHaveLength(1);

    client.disconnect();
    expect(client.getStatus()).toBe(ChatSocketStatus.DISCONNECTED);
  });

  it("throws when sending while disconnected or with blank text", async () => {
    const sockets: MockWebSocket[] = [];
    const client = new ChatSocketClient({
      baseUrl: "http://localhost:8080",
      getAccessToken: () => "jwt-token",
      webSocketFactory: (url) => {
        const ws = new MockWebSocket(url);
        sockets.push(ws);
        return ws;
      },
    });

    expect(() => client.sendMessage(2, "hi")).toThrow("not connected");

    await client.connect();
    sockets[0]?.triggerOpen();
    expect(() => client.sendMessage(2, "   ")).toThrow("cannot be empty");
    client.disconnect();
  });

  it("reconnects with exponential backoff after unexpected close and stops on disconnect", async () => {
    const sockets: MockWebSocket[] = [];
    const client = new ChatSocketClient({
      baseUrl: "http://localhost:8080",
      getAccessToken: async () => "jwt-token",
      reconnectBaseDelayMs: 500,
      reconnectMaxDelayMs: 4000,
      webSocketFactory: (url) => {
        const ws = new MockWebSocket(url);
        sockets.push(ws);
        return ws;
      },
    });

    await client.connect();
    sockets[0]?.triggerOpen();
    sockets[0]?.triggerClose();

    expect(client.getStatus()).toBe(ChatSocketStatus.RECONNECTING);
    await vi.advanceTimersByTimeAsync(499);
    expect(sockets).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(1);
    expect(sockets).toHaveLength(2);

    sockets[1]?.triggerClose();
    await vi.advanceTimersByTimeAsync(999);
    expect(sockets).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(sockets).toHaveLength(3);

    client.disconnect();
    expect(client.getStatus()).toBe(ChatSocketStatus.DISCONNECTED);
    await vi.advanceTimersByTimeAsync(10000);
    expect(sockets).toHaveLength(3);
  });

  it("emits an error when no token is available", async () => {
    const errors: string[] = [];
    const client = new ChatSocketClient({
      baseUrl: "http://localhost:8080",
      getAccessToken: () => null,
    });
    client.onError((err) => errors.push(err));

    await client.connect();
    expect(client.getStatus()).toBe(ChatSocketStatus.DISCONNECTED);
    expect(errors).toHaveLength(1);
  });
});
