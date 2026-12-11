import type { IUserSharable } from "./user.js";

export interface IInvoice {
  id: number;
  charge_amount: number;
  description: string;
  status: string;
  create_date: string;
  reservation_id: number;
  user_id: number;
}

export interface IUpdateInvoice {
  id: number;
  charge_amount: number;
  description: string;
  status: string;
}

export interface IPaymentResult {
  invoice: IInvoice;
  user: IUserSharable;
}

export interface InvoiceWithUser {
  invoice: IInvoice;
  user: IUserSharable;
}

export interface IPaymentPayResult {
  stripe_client_secret: string;
}

export interface IPaymentRegister {
  email: string;
  password: string;
  username: string;
  firstname: string;
  lastname: string;
  phone_number: string;
  citizen_id: string;
}
