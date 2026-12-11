import { FetcherWrapper } from "./fetcher-wrapper.js";

export interface ISetting {
  charge_within_hour: number;
  charge_more_than_a_hour: number;
  charge_more_than_a_day: number;
}

export interface ISettingUpdate extends ISetting {}

export class SettingService {
  private fetcher: FetcherWrapper;

  constructor(fetcher: FetcherWrapper) {
    this.fetcher = fetcher;
  }

  get() {
    return this.fetcher.get("/settings/get");
  }

  adminUpdate(data: ISettingUpdate) {
    return this.fetcher.post("/settings/admin/set", data);
  }
}
