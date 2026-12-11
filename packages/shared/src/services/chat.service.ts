import type { ApiClient } from "../client/api-client.js";
import type { ChatHead, ChatMessage } from "../types/chat.js";
import type { PaginationOptions, PaginationResult } from "../types/pagination.js";

/**
 * Service handling REST endpoints for chat conversation heads and message history.
 */
export class ChatService {
  private readonly client: ApiClient;

  constructor(client: ApiClient) {
    this.client = client;
  }

  /**
   * Lists paginated conversation summaries for the authenticated user.
   * @param options Pagination, sorting, and search parameters.
   */
  public listChatHeads(
    options?: Partial<PaginationOptions>,
  ): Promise<PaginationResult<ChatHead>> {
    return this.client.get<PaginationResult<ChatHead>>(
      "/api/v1/chat/heads/",
      options,
    );
  }

  /**
   * Lists paginated chat history between the authenticated user and a peer.
   * @param query Query parameters including the target peer user ID.
   */
  public listMessages(
    query: Partial<PaginationOptions> & { to_user_id: number },
  ): Promise<PaginationResult<ChatMessage>> {
    return this.client.get<PaginationResult<ChatMessage>>(
      "/api/v1/chat/messages/",
      query,
    );
  }
}
