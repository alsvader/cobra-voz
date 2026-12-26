import { describe, expect, it } from "vitest";
import {
  isLocalMenuSimulatorAllowed,
  isMockMenuPaymentUrl,
  selectMenuPaymentUrl,
} from "./local-payment-guard";

const local = {
  NEXT_PUBLIC_APP_ENV: "local",
  DATABASE_URL: "postgres://user:pass@127.0.0.1:54322/local",
};
const token = "a".repeat(32);
const mock =
  "https://app.mipey.mx/payment-link/mock-link-12345678-1234-4123-8123-123456789abc";
const real = "https://app.mipey.mx/payment-link/link-real";

describe("simulador local de pedidos", () => {
  it("solo habilita host y base locales con entorno local explícito", () => {
    expect(isLocalMenuSimulatorAllowed("localhost:3101", local)).toBe(true);
    expect(isLocalMenuSimulatorAllowed("127.0.0.1:3101", local)).toBe(true);
    expect(isLocalMenuSimulatorAllowed("[::1]:3101", local)).toBe(true);
    for (const host of [
      "example.com",
      "localhost.example.com",
      "evil@localhost",
      null,
    ])
      expect(isLocalMenuSimulatorAllowed(host, local)).toBe(false);
    expect(
      isLocalMenuSimulatorAllowed("localhost:3101", {
        ...local,
        DATABASE_URL: "postgres://user:pass@db.example.com/prod",
      }),
    ).toBe(false);
    expect(
      isLocalMenuSimulatorAllowed("localhost:3101", {
        ...local,
        NEXT_PUBLIC_APP_ENV: "preview",
      }),
    ).toBe(false);
    expect(
      isLocalMenuSimulatorAllowed("localhost:3101", {
        ...local,
        VERCEL_ENV: "production",
      }),
    ).toBe(false);
    expect(
      isLocalMenuSimulatorAllowed("localhost:3101", {
        ...local,
        VERCEL_ENV: "preview",
      }),
    ).toBe(false);
    expect(isLocalMenuSimulatorAllowed("localhost:3101", {})).toBe(false);
  });
  it("solo sustituye el enlace mock local; preserva enlaces reales y no locales", () => {
    expect(isMockMenuPaymentUrl(mock)).toBe(true);
    expect(isMockMenuPaymentUrl(real)).toBe(false);
    expect(
      isMockMenuPaymentUrl(mock.replace("app.mipey.mx", "example.com")),
    ).toBe(false);
    expect(
      selectMenuPaymentUrl(mock, token, "localhost:3101", "mock", local),
    ).toBe(`/pedido/${token}/simulador`);
    expect(
      selectMenuPaymentUrl(real, token, "localhost:3101", "mock", local),
    ).toBe(real);
    expect(
      selectMenuPaymentUrl(mock, token, "localhost:3101", "real", local),
    ).toBe(mock);
    expect(
      selectMenuPaymentUrl(mock, token, "example.com", "mock", local),
    ).toBe(mock);
    expect(
      selectMenuPaymentUrl(mock, token, "localhost:3101", "mock", {
        ...local,
        VERCEL_ENV: "production",
      }),
    ).toBe(mock);
    expect(
      selectMenuPaymentUrl(null, token, "localhost:3101", "mock", local),
    ).toBeNull();
  });
});
