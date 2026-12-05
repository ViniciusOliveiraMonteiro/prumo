import assert from "node:assert/strict";
import { test } from "node:test";
import {
  categoryInput,
  expenseInput,
} from "../src/lib/finance/expense-input.ts";

test("category name and expense cents are normalized exactly", () => {
  assert.deepEqual(categoryInput(" Mercado "), { name: "Mercado" });
  assert.equal(categoryInput(" "), null);
  assert.equal(categoryInput("x".repeat(81)), null);
  const expense = expenseInput(
    "account",
    "category",
    " Feira ",
    "130,01",
    "2026-02-02",
  );
  assert.deepEqual(expense, {
    accountId: "account",
    categoryId: "category",
    amountCents: "13001",
    currency: "BRL",
    effectiveDate: "2026-02-02",
    description: "Feira",
  });
  for (const amount of ["0", "-1", "1,001", "90071992547409,92"]) {
    assert.equal(
      expenseInput("account", "category", "Feira", amount, "2026-02-02"),
      null,
    );
  }
  assert.equal(expenseInput("account", "", "Feira", "1", "2026-02-02"), null);
  assert.equal(
    expenseInput("account", "category", "Feira", "1", "2026-02-30"),
    null,
  );
});
