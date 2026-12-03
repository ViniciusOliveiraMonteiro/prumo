import type { CreateAccountClient, CreateIncomeClient } from "./client";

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
