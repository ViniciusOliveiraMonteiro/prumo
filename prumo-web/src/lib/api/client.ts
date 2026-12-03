export type ApiResult<T> =
  { status: number; data: T } | { status: number; data: null };

export interface ReadApiClient {
  get<T>(path: string): Promise<ApiResult<T>>;
}

export interface SignInClient {
  signIn(email: string, password: string): Promise<number>;
}

export type CreateAccountInput = {
  name: string;
  currency: "BRL";
  openingDate: string;
  openingBalanceCents: string;
};

export interface CreateAccountClient {
  create(
    householdId: string,
    key: string,
    input: CreateAccountInput,
  ): Promise<number>;
}

export type CreateIncomeInput = {
  accountId: string;
  amountCents: string;
  currency: "BRL";
  effectiveDate: string;
  description: string;
};

export type IncomeCreated = {
  eventId: string;
  state: "APPLIED" | "PENDING_PRE_OPENING";
  effectiveDate: string;
};

export interface CreateIncomeClient {
  create(
    householdId: string,
    key: string,
    input: CreateIncomeInput,
  ): Promise<ApiResult<IncomeCreated>>;
}
