export interface IUserSharable {
  id: number;
  email: string;
  firstname: string;
  lastname: string;
  phone_number: string;
  username: string;
}

export interface IUserFull {
  id: number;
  citizen_id: string;
  email: string;
  firstname: string;
  lastname: string;
  phone_number: string;
  username: string;
}

export interface IUserUpdateDTO {
  // id: number;
  firstname: string;
  lastname: string;
  phone_number: string;
  citizen_id: string;
}
