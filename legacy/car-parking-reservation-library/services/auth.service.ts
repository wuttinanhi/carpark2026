import type { AuthResponse, IAuthLogin, IAuthRegister } from "../types/auth.js";
import type { FetcherWrapper } from "./fetcher-wrapper.js";

export class AuthService {
  private fetcher: FetcherWrapper;

  constructor(fetcher: FetcherWrapper) {
    this.fetcher = fetcher;
  }

  public async login(loginInfo: IAuthLogin): Promise<AuthResponse> {
    return this.fetcher.post("/auth/login", loginInfo);
  }

  public async register(registerInfo: IAuthRegister) {
    return this.fetcher.post("/auth/register", registerInfo);
  }
}
