import type { IUserSharable } from "./user.js";

export interface ICar {
  id: number;
  license_plate: string;
  owner_id: number;
  type: string;
  user?: IUserSharable;
  owner: IUserSharable | null;
}

export interface ICarAddDto {
  license_plate: string;
  type: string;
}

export interface AdminCarAddDTO extends ICarAddDto {
  owner_id: number;
}

export interface ICarUpdateDto {
  id: number;
  license_plate: string;
  type: string;
}

export interface AdminCarUpdateDTO extends ICarUpdateDto {
  owner_id: number;
}

export interface ICarSearchByLicensePlateResult {
  id: number;
  license_plate: string;
  owner: IUserSharable;
  owner_id: number;
  type: string;
}
