import type { ResponseWithMessage } from "../types/common.js";
import type { PaginationResult } from "../types/pagination.js";
import type {
  AdminParkingLotAddDTO,
  AdminParkingLotDeleteDTO,
  AdminParkingLotUpdateDTO,
  IParkingLot,
  IParkingLotAvailable,
} from "../types/parkinglot.js";
import { FetcherWrapper } from "./fetcher-wrapper.js";

export class ParkingLotService {
  private fetcher: FetcherWrapper;

  constructor(fetcher: FetcherWrapper) {
    this.fetcher = fetcher;
  }

  adminGetAvailable(): Promise<PaginationResult<IParkingLot>> {
    return this.fetcher.get("/parking_lot/admin/available");
  }

  adminAdd(data: AdminParkingLotAddDTO): Promise<IParkingLot> {
    return this.fetcher.post("/parking_lot/admin/add", data);
  }

  adminUpdate(data: AdminParkingLotUpdateDTO): Promise<IParkingLot> {
    return this.fetcher.patch("/parking_lot/admin/update", data);
  }

  adminDelete(data: AdminParkingLotDeleteDTO): Promise<ResponseWithMessage> {
    return this.fetcher.delete("/parking_lot/admin/remove", data);
  }

  public async getAvailable(): Promise<IParkingLotAvailable[]> {
    return this.fetcher.get("/parking_lot/available");
  }
}
