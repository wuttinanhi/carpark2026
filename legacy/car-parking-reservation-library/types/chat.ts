import type { PaginationOptions } from "./pagination.js";
import type { IUserSharable } from "./user.js";

export interface IChat {
  id: number;
  from_user_id: number;
  to_user_id: number;
  message: string;
  send_date: string;
}

export interface IChatHead {
  id: number;
  last_chat: IChatHeadLastChat | null;
  last_update_date: string;
  target_user: IUserSharable;
  target_user_id: number;
  user_id: number;
}

export interface ChatHistoryPaginationOptions extends PaginationOptions {
  to_user_id: number;
}

export interface IChatHeadLastChat {
  from_user_id: number;
  id: number;
  message: string;
  send_date: string;
  to_user_id: number;
}
