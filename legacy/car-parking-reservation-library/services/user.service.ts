import type {
  PaginationOptions,
  PaginationResult,
} from "../types/pagination.js";
import type { IUserFull, IUserUpdateDTO } from "../types/user.js";
import { FetcherWrapper } from "./fetcher-wrapper.js";

export class UserService {
  private fetcher: FetcherWrapper;

  constructor(fetcher: FetcherWrapper) {
    this.fetcher = fetcher;
  }

  adminPagination(
    opts: PaginationOptions
  ): Promise<PaginationResult<IUserFull>> {
    return this.fetcher.paginate("/user/admin/search", opts);
  }

  adminUpdate(userID: any, data: IUserUpdateDTO) {
    return this.fetcher.patch(`/user/admin/update`, data, { id: userID });
  }

  get(userid: number) {
    return this.fetcher.get("/user/get", { id: userid });
  }

  getSelf() {
    return this.fetcher.get("/user/me");
  }

  async updateProfile(data: IUserUpdateDTO) {
    return this.fetcher.patch("user/update", data);
  }
}
