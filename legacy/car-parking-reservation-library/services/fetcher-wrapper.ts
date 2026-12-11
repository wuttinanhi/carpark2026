import { FetchError } from "../types/error.js";
import type {
  PaginationOptions,
  PaginationResult,
} from "../types/pagination.js";

export interface FetcherWrapperRequest {
  method: "GET" | "POST" | "PATCH" | "DELETE";
  url: string;
  queryParams?: any;
  body?: any;
  headers?: HeadersInit;
}

export class FetcherWrapper {
  protected baseURL = "";
  protected jwt = "";

  constructor(baseUrl: string, jwt: string) {
    this.baseURL = baseUrl;
    this.jwt = jwt;
  }

  protected urlMaker(url: string, params?: any) {
    return `${this.baseURL}${url}?${new URLSearchParams({
      ...params,
    }).toString()}`;
  }

  public async fetch(req: FetcherWrapperRequest) {
    if (!this.baseURL || this.baseURL.length <= 0) {
      console.warn("FetcherWrapper baseURL is not set");
    }

    if (!this.jwt || this.jwt.length <= 0) {
      console.warn("FetcherWrapper jwt is not set");
    }

    const fetchOptions: RequestInit = {
      method: req.method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.jwt}`,
      },
    };

    if (req.body) {
      fetchOptions.body = JSON.stringify(req.body);
    }

    if (req.headers) {
      fetchOptions.headers = req.headers;
    }

    const response = await fetch(
      this.urlMaker(req.url, req.queryParams),
      fetchOptions
    );

    // parse json
    const json = await response.json();

    // if response is not ok, throw an error
    if (!response.ok) {
      throw new FetchError(json);
    }

    // if response is ok, return the json
    return json;
  }

  async get(url: string, params?: any) {
    return this.fetch({
      method: "GET",
      url: url,
      queryParams: params,
    });
  }

  async post(url: string, body: any, params?: any) {
    return this.fetch({
      method: "POST",
      url: url,
      body: body,
      queryParams: params,
    });
  }

  async patch(url: string, body: any, params?: any) {
    return this.fetch({
      method: "PATCH",
      url: url,
      body: body,
      queryParams: params,
    });
  }

  async delete(url: string, body: any, params?: any) {
    return this.fetch({
      method: "DELETE",
      url: url,
      body: body,
      queryParams: params,
    });
  }

  async paginate<T>(
    url: string,
    paginationOptions: PaginationOptions
  ): Promise<PaginationResult<T>> {
    // Perform the fetch using GET
    const response = await this.fetch({
      method: "GET",
      url: url,
      queryParams: paginationOptions,
    });

    // Return the response as FetcherWrapperPaginationResult<T>
    return response as PaginationResult<T>;
  }
}
