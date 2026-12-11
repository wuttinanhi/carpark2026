export interface IAuthRegister {
  email: string;
  password: string;
  username: string;
  firstname: string;
  lastname: string;
  phone_number: string;
  citizen_id: string;
}

export interface IAuthLogin {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
}
