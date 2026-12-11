import type { ChatHistoryPaginationOptions, IChatHead } from "../types/chat.js";
import type {
  PaginationOptions,
  PaginationResult,
} from "../types/pagination.js";
import type { FetcherWrapper } from "./fetcher-wrapper.js";

export class ChatService {
  private fetcher: FetcherWrapper;

  constructor(fetcher: FetcherWrapper) {
    this.fetcher = fetcher;
  }

  public async listChatHead(
    query: PaginationOptions
  ): Promise<PaginationResult<IChatHead>> {
    return this.fetcher.get("/chat/chat_head/list", query);
  }

  public async listChatHistory(query: ChatHistoryPaginationOptions) {
    return this.fetcher.get("/chat/chat/list", query);
  }
}
