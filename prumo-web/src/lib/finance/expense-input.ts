import type { CreateCategoryInput, CreateExpenseInput } from "../api/client";
import { incomeInput } from "./income-input.ts";

export function categoryInput(name: string): CreateCategoryInput | null {
  const normalized = name.trim();
  return normalized.length >= 1 &&
    normalized.length <= 80 &&
    !normalized.includes("\0")
    ? { name: normalized }
    : null;
}

export function expenseInput(
  accountId: string,
  categoryId: string,
  description: string,
  amount: string,
  effectiveDate: string,
): CreateExpenseInput | null {
  const base = incomeInput(accountId, description, amount, effectiveDate);
  return base && categoryId ? { ...base, categoryId } : null;
}
