import { describe, expect, it, vi } from "vitest";
import {
  ApiClient,
  InvoiceStatus,
  MemoryTokenStorage,
  SortDirection,
  UserRole,
  createServiceRegistry,
} from "../src/index.js";

function createTestRegistry(responder: (url: string, init?: RequestInit) => unknown) {
  const storage = new MemoryTokenStorage();
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const body = responder(String(input), init);
    if (body === undefined) {
      return new Response(null, { status: 204 });
    }
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });

  const apiClient = new ApiClient({
    baseUrl: "http://localhost:8080",
    tokenStorage: storage,
    fetchImpl: fetchMock,
  });
  return {
    storage,
    fetchMock,
    services: createServiceRegistry(apiClient),
  };
}

describe("Domain services and registry", () => {
  it("handles auth login, token storage, password changes, and logout", async () => {
    const loginPayload = {
      access: "access-jwt",
      refresh: "refresh-jwt",
      user: {
        id: 1,
        email: "driver@example.com",
        username: "driver1",
        firstname: "Somchai",
        lastname: "Dee",
        phone_number: "0812345678",
        citizen_id: "1234567890123",
        role: UserRole.USER,
      },
    };

    const { storage, fetchMock, services } = createTestRegistry((url) => {
      if (url.endsWith("/api/v1/auth/login/")) {
        return loginPayload;
      }
      return { message: "ok" };
    });

    const loginRes = await services.auth.login({
      email: "driver@example.com",
      password: "Password123!",
    });
    expect(loginRes.user.email).toBe("driver@example.com");
    expect(storage.getTokens()).toEqual({
      access: "access-jwt",
      refresh: "refresh-jwt",
    });

    await services.auth.changePassword({
      password: "Password123!",
      new_password: "NewPassword123!",
    });
    expect(fetchMock.mock.calls[1]?.[0]).toBe(
      "http://localhost:8080/api/v1/auth/change-password/",
    );

    await services.auth.adminChangePassword({
      user_id: 2,
      new_password: "ResetPassword123!",
    });
    expect(fetchMock.mock.calls[2]?.[0]).toBe(
      "http://localhost:8080/api/v1/auth/admin/change-password/",
    );

    await services.auth.logout();
    expect(storage.getTokens()).toBeNull();
  });

  it("calls expected user, car, and parking lot endpoints", async () => {
    const { fetchMock, services } = createTestRegistry(() => ({ ok: true }));
    const pagination = {
      page: 1,
      limit: 10,
      order_by: "id",
      sort_by: SortDirection.ASC,
      search: "abc",
    };

    await services.users.getMe();
    await services.users.updateMe({
      firstname: "A",
      lastname: "B",
      phone_number: "0899999999",
      citizen_id: "1234567890123",
    });
    await services.users.getById(5);
    await services.users.adminSearch(pagination);
    await services.users.adminUpdate(5, {
      firstname: "A",
      lastname: "B",
      phone_number: "0899999999",
      citizen_id: "1234567890123",
    });
    await services.users.adminRemove(5);

    await services.cars.listMine();
    await services.cars.create({ license_plate: "1กก-1234", car_type: "Sedan" });
    await services.cars.update(3, { license_plate: "1กก-1234", car_type: "SUV" });
    await services.cars.remove(3);
    await services.cars.searchByLicensePlate("1กก-1234");
    await services.cars.adminList(pagination);
    await services.cars.adminCreate({
      owner_id: 5,
      license_plate: "2ขข-9999",
      car_type: "Sedan",
    });
    await services.cars.adminUpdate(9, {
      owner_id: 5,
      license_plate: "2ขข-9999",
      car_type: "Van",
    });
    await services.cars.adminRemove(9);

    await services.parkingLots.listAvailable();
    await services.parkingLots.adminList();
    await services.parkingLots.adminCreate({ location: "A-01", open_status: true });
    await services.parkingLots.adminUpdate(4, { location: "A-02", open_status: false });
    await services.parkingLots.adminRemove(4);

    const calledUrls = fetchMock.mock.calls.map(([url, init]) => [
      init?.method,
      String(url),
    ]);

    expect(calledUrls).toEqual([
      ["GET", "http://localhost:8080/api/v1/users/me/"],
      ["PATCH", "http://localhost:8080/api/v1/users/me/"],
      ["GET", "http://localhost:8080/api/v1/users/5/"],
      [
        "GET",
        "http://localhost:8080/api/v1/admin/users/?page=1&limit=10&order_by=id&sort_by=ASC&search=abc",
      ],
      ["PATCH", "http://localhost:8080/api/v1/admin/users/5/"],
      ["DELETE", "http://localhost:8080/api/v1/admin/users/5/"],
      ["GET", "http://localhost:8080/api/v1/cars/"],
      ["POST", "http://localhost:8080/api/v1/cars/"],
      ["PATCH", "http://localhost:8080/api/v1/cars/3/"],
      ["DELETE", "http://localhost:8080/api/v1/cars/3/"],
      [
        "GET",
        "http://localhost:8080/api/v1/cars/search/?license_plate=1%E0%B8%81%E0%B8%81-1234",
      ],
      [
        "GET",
        "http://localhost:8080/api/v1/admin/cars/?page=1&limit=10&order_by=id&sort_by=ASC&search=abc",
      ],
      ["POST", "http://localhost:8080/api/v1/admin/cars/"],
      ["PATCH", "http://localhost:8080/api/v1/admin/cars/9/"],
      ["DELETE", "http://localhost:8080/api/v1/admin/cars/9/"],
      ["GET", "http://localhost:8080/api/v1/parking-lots/available/"],
      ["GET", "http://localhost:8080/api/v1/admin/parking-lots/"],
      ["POST", "http://localhost:8080/api/v1/admin/parking-lots/"],
      ["PATCH", "http://localhost:8080/api/v1/admin/parking-lots/4/"],
      ["DELETE", "http://localhost:8080/api/v1/admin/parking-lots/4/"],
    ]);
  });

  it("calls expected pricing, reservation, payment, and chat endpoints", async () => {
    const { fetchMock, services } = createTestRegistry(() => ({ ok: true }));

    await services.pricing.getPricing();
    await services.pricing.adminUpdatePricing({
      charge_within_hour: 0,
      charge_more_than_a_hour: 20,
      charge_more_than_a_day: 200,
    });

    await services.reservations.listMine({ page: 1, limit: 10 });
    await services.reservations.create({ car_id: 2, parking_lot_id: 7 });
    await services.reservations.end(11);
    await services.reservations.adminList({ page: 1, limit: 20 });
    await services.reservations.adminEnd(11);
    await services.reservations.adminRemove(11);

    await services.payments.getStripePublicKey();
    await services.payments.listMyInvoices({ page: 1, limit: 10 });
    await services.payments.payInvoice(15);
    await services.payments.adminListInvoices({ page: 1, limit: 10 });
    await services.payments.adminUpdateInvoice(15, {
      charge_amount: 50,
      status: InvoiceStatus.PAID,
      description: "Manual settlement",
    });
    await services.payments.adminRemoveInvoice(15);
    await services.payments.adminCreatePaymentLink(
      15,
      "http://localhost:8082/dashboard/payments",
    );

    await services.chat.listChatHeads({ page: 1, limit: 20 });
    await services.chat.listMessages({
      to_user_id: 4,
      page: 1,
      limit: 50,
      order_by: "send_date",
      sort_by: SortDirection.DESC,
    });

    const calledUrls = fetchMock.mock.calls.map(([url, init]) => [
      init?.method,
      String(url),
    ]);

    expect(calledUrls).toEqual([
      ["GET", "http://localhost:8080/api/v1/settings/pricing/"],
      ["PUT", "http://localhost:8080/api/v1/admin/settings/pricing/"],
      ["GET", "http://localhost:8080/api/v1/reservations/?page=1&limit=10"],
      ["POST", "http://localhost:8080/api/v1/reservations/"],
      ["POST", "http://localhost:8080/api/v1/reservations/11/end/"],
      ["GET", "http://localhost:8080/api/v1/admin/reservations/?page=1&limit=20"],
      ["POST", "http://localhost:8080/api/v1/admin/reservations/11/end/"],
      ["DELETE", "http://localhost:8080/api/v1/admin/reservations/11/"],
      ["GET", "http://localhost:8080/api/v1/payments/stripe/public-key/"],
      ["GET", "http://localhost:8080/api/v1/payments/invoices/?page=1&limit=10"],
      ["POST", "http://localhost:8080/api/v1/payments/invoices/15/pay/"],
      [
        "GET",
        "http://localhost:8080/api/v1/admin/payments/invoices/?page=1&limit=10",
      ],
      ["PATCH", "http://localhost:8080/api/v1/admin/payments/invoices/15/"],
      ["DELETE", "http://localhost:8080/api/v1/admin/payments/invoices/15/"],
      [
        "POST",
        "http://localhost:8080/api/v1/admin/payments/invoices/15/payment-link/",
      ],
      ["GET", "http://localhost:8080/api/v1/chat/heads/?page=1&limit=20"],
      [
        "GET",
        "http://localhost:8080/api/v1/chat/messages/?to_user_id=4&page=1&limit=50&order_by=send_date&sort_by=DESC",
      ],
    ]);
  });
});
