export class BaseService {
  private static apiURL: string;
  private static JWT: string;

  public static getAPIURL() {
    return this.apiURL;
  }

  public static setAPIURL(url: string) {
    this.apiURL = url;
  }

  public static setJWT(token: string) {
    BaseService.JWT = token;
  }

  public static getJWT() {
    return BaseService.JWT;
  }
}
