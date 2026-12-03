import assert from "node:assert/strict";
import { test } from "node:test";
import { incomeInput } from "../src/lib/finance/income-input.ts";

const input = (amount, date = "2026-02-02", description = " Salário ") =>
  incomeInput("account-id", description, amount, date);

test("received income keeps exact positive cents and rejects invalid amounts", () => {
  assert.deepEqual(input("1.234,56"), {
    accountId: "account-id",
    amountCents: "123456",
    currency: "BRL",
    effectiveDate: "2026-02-02",
    description: "Salário",
  });
  assert.equal(input("90.071.992.547.409,91")?.amountCents, "9007199254740991");
  for (const amount of [
    "0",
    "0,00",
    "-1,00",
    "1,234",
    "1.23,45",
    "90.071.992.547.409,92",
  ]) {
    assert.equal(input(amount), null, amount);
  }
});

test("income requires a real civil date and normalized description", () => {
  assert.equal(input("1,00", "2026-02-29"), null);
  assert.equal(input("1,00", ""), null);
  assert.equal(input("1,00", "2026-02-02", "  "), null);
  assert.equal(input("1,00", "2026-02-02", "a".repeat(241)), null);
});
