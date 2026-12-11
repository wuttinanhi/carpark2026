import type {
  AdminCarAddDTO,
  ICar,
  ICarAddDto,
  ICarSearchByLicensePlateResult,
  ICarUpdateDto,
} from "../types/car.js";
import type { PaginationOptions } from "../types/pagination.js";
import { type PaginationResult } from "../types/pagination.js";
import { FetcherWrapper } from "./fetcher-wrapper.js";

export class CarService {
  private fetcher: FetcherWrapper;

  constructor(fetcher: FetcherWrapper) {
    this.fetcher = fetcher;
  }

  public listCar(query: PaginationOptions): Promise<ICar[]> {
    return this.fetcher.get("/car/list", query);
  }

  public addCar(data: ICarAddDto): Promise<void> {
    return this.fetcher.post("/car/add", data);
  }

  public updateCar(data: ICarUpdateDto): Promise<void> {
    return this.fetcher.patch("/car/update", data);
  }

  public removeCar(id: number): Promise<void> {
    return this.fetcher.delete("/car/remove", { id });
  }

  public searchCarByLicensePlate(
    licensePlate: string
  ): Promise<ICarSearchByLicensePlateResult> {
    return this.fetcher.post("/car/search", { license_plate: licensePlate });
  }

  adminPaginationCar(opts: PaginationOptions): Promise<PaginationResult<ICar>> {
    return this.fetcher.paginate("/car/admin/list", opts);
  }

  public adminAddCar(data: AdminCarAddDTO): Promise<ICar> {
    return this.fetcher.post("/car/admin/add", data);
  }

  public adminUpdateCar(data: ICarUpdateDto): Promise<ICar> {
    return this.fetcher.patch("/car/admin/update", data);
  }

  public adminRemoveCar(id: number): Promise<ICar> {
    return this.fetcher.delete("/car/admin/remove", { id });
  }
}
