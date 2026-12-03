import { describe, expect, it } from "vitest";
import { assertSafeDemoDatabase } from "./safety.js";

describe("assertSafeDemoDatabase", () => {
  it("allows the local CRSA development database", () => {
    expect(() => assertSafeDemoDatabase("postgres://crsa:local@localhost:5432/crsa", "development")).not.toThrow();
  });

  it("allows the loopback test database", () => {
    expect(() => assertSafeDemoDatabase("postgresql://crsa:local@127.0.0.1:5432/crsa_test", "test")).not.toThrow();
  });

  it("rejects production mode", () => {
    expect(() => assertSafeDemoDatabase("postgres://crsa:local@localhost:5432/crsa", "production")).toThrow(/production/);
  });

  it("rejects remote database hosts even outside production", () => {
    expect(() => assertSafeDemoDatabase("postgres://crsa:secret@db.example.com:5432/crsa", "development")).toThrow(/localhost/);
  });

  it("rejects unexpected database names on localhost", () => {
    expect(() => assertSafeDemoDatabase("postgres://crsa:local@localhost:5432/postgres", "development")).toThrow(/localhost/);
  });

  it("rejects malformed and non-PostgreSQL URLs", () => {
    expect(() => assertSafeDemoDatabase("not-a-url", "development")).toThrow(/valid DATABASE_URL/);
    expect(() => assertSafeDemoDatabase("mysql://localhost/crsa", "development")).toThrow(/PostgreSQL/);
  });
});
