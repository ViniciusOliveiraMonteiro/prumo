"use client";

import type { components } from "../../lib/api/generated";
import { browserCreateIncomeClient } from "../../lib/api/browser-finance";
import { useCreateIncome } from "./useCreateIncome";

type Account = components["schemas"]["AccountResponse"];

export function IncomeCreateForm({
  householdId,
  accounts,
}: {
  householdId: string;
  accounts: Account[];
}) {
  const form = useCreateIncome(
    browserCreateIncomeClient,
    householdId,
    accounts[0]?.id ?? "",
  );
  const account = accounts.find((item) => item.id === form.accountId);
  const locked = form.pending || form.uncertain || form.reconcileRequired;
  return (
    <section aria-labelledby="create-income-title" className="create-account">
      <h2 id="create-income-title">Registrar receita recebida</h2>
      <p>
        Informe o dia em que o dinheiro entrou na conta. A data de registro no
        Prumo é separada.
      </p>
      <form onSubmit={form.submit} className="account-form">
        <label htmlFor="income-account">Conta</label>
        <select
          id="income-account"
          value={form.accountId}
          onChange={(event) => form.setAccountId(event.target.value)}
          disabled={locked}
          required
        >
          {accounts.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        <small>Marco da conta: {account?.openingDate}</small>
        <label htmlFor="income-description">Descrição</label>
        <input
          id="income-description"
          maxLength={240}
          value={form.description}
          onChange={(event) => form.setDescription(event.target.value)}
          disabled={locked}
          required
        />
        <label htmlFor="income-amount">Valor recebido (R$)</label>
        <input
          id="income-amount"
          type="text"
          inputMode="decimal"
          maxLength={24}
          placeholder="0,00"
          value={form.amount}
          onChange={(event) => form.setAmount(event.target.value)}
          disabled={locked}
          required
        />
        <label htmlFor="income-date">Dia efetivo</label>
        <input
          id="income-date"
          type="date"
          value={form.effectiveDate}
          onChange={(event) => form.setEffectiveDate(event.target.value)}
          disabled={locked}
          required
        />
        {account &&
          form.effectiveDate &&
          form.effectiveDate < account.openingDate && (
            <p role="status">
              Esse dia é anterior ao marco. O registro ficará pendente, sem
              alterar o saldo nem reconhecer receita.
            </p>
          )}
        {form.message && <p role="status">{form.message}</p>}
        {form.created && (
          <p>
            Evento registrado: <code>{form.created.eventId}</code> ·{" "}
            {form.created.effectiveDate} ·{" "}
            {form.created.state === "APPLIED"
              ? "incluído"
              : "pendente anterior ao marco"}
          </p>
        )}
        {!form.conflict && !form.reconcileRequired && (
          <button type="submit" disabled={form.pending}>
            {form.pending
              ? "Enviando…"
              : form.uncertain
                ? "Tentar novamente"
                : "Registrar receita"}
          </button>
        )}
        {form.uncertain && (
          <button
            type="button"
            className="secondary-button"
            onClick={form.discard}
          >
            Descartar tentativa e conferir movimentos
          </button>
        )}
        {form.reconcileRequired && !form.storageUnavailable && (
          <button
            type="button"
            className="secondary-button"
            onClick={form.acknowledgeReconciliation}
          >
            Conferi os movimentos
          </button>
        )}
      </form>
    </section>
  );
}
