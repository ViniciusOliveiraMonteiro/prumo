import type {
  CreateAccountClient,
  CreateIncomeClient,
  CreateCategoryClient,
  CreateExpenseClient,
} from "./client";

export const browserCreateAccountClient: CreateAccountClient = {
  async create(householdId, key, input) {
    const response = await fetch(
      `/api/households/${encodeURIComponent(householdId)}/accounts`,
      {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": key,
        },
        body: JSON.stringify(input),
        cache: "no-store",
      },
    );
    return response.status;
  },
};

export const browserCreateIncomeClient: CreateIncomeClient = {
  async create(householdId, key, input) {
    const response = await fetch(
      `/api/households/${encodeURIComponent(householdId)}/transactions/income`,
      {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": key,
        },
        body: JSON.stringify(input),
        cache: "no-store",
      },
    );
    return response.status === 201
      ? {
          status: 201,
          data: (await response.json()) as {
            eventId: string;
            state: "APPLIED" | "PENDING_PRE_OPENING";
            effectiveDate: string;
          },
        }
      : { status: response.status, data: null };
  },
};

async function createFinance<T>(
  path: string,
  key: string,
  input: unknown,
): Promise<{ status: number; data: T | null }> {
  const response = await fetch(path, {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json", "Idempotency-Key": key },
    body: JSON.stringify(input),
  });
  return {
    status: response.status,
    data: response.status === 201 ? ((await response.json()) as T) : null,
  };
}

export const browserCreateCategoryClient: CreateCategoryClient = {
  create(householdId, key, input) {
    return createFinance(
      `/api/households/${encodeURIComponent(householdId)}/expense-categories`,
      key,
      input,
    );
  },
};

export const browserCreateExpenseClient: CreateExpenseClient = {
  create(householdId, key, input) {
    return createFinance(
      `/api/households/${encodeURIComponent(householdId)}/transactions/expenses`,
      key,
      input,
    );
  },
};
