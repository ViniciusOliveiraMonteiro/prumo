"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { components } from "../../lib/api/generated";
import { browserCreateExpenseClient } from "../../lib/api/browser-finance";
import { expenseInput } from "../../lib/finance/expense-input";
import { useCreateFinanceCommand } from "./useCreateFinanceCommand";

type Account = components["schemas"]["AccountResponse"];
type Category = components["schemas"]["CategoryResponse"];

export function ExpenseCreateForm({
  householdId,
  accounts,
  categories,
}: {
  householdId: string;
  accounts: Account[];
  categories: Category[];
}) {
  const router = useRouter();
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const command = useCreateFinanceCommand(
    "expense",
    householdId,
    browserCreateExpenseClient.create,
  );
  const account = accounts.find((item) => item.id === accountId);
  const selectedCategoryId = categories.some((item) => item.id === categoryId)
    ? categoryId
    : (categories[0]?.id ?? "");
  const locked =
    command.pending || command.uncertain || command.reconcileRequired;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void command.submit(
      expenseInput(
        accountId,
        selectedCategoryId,
        description,
        amount,
        effectiveDate,
      ),
      (created, input) => {
        setDescription("");
        setAmount("");
        setEffectiveDate("");
        const url = new URL(window.location.href);
        url.searchParams.set("household", householdId);
        url.searchParams.set("account", input.accountId);
        url.searchParams.delete("cursor");
        router.replace(`${url.pathname}?${url.searchParams.toString()}`);
        void created;
      },
    );
  }

  return (
    <section aria-labelledby="create-expense-title" className="create-account">
      <h2 id="create-expense-title">Registrar despesa debitada</h2>
      <p>
        Informe o dia em que o dinheiro saiu da conta. Compras ainda não
        debitadas usam outro fluxo.
      </p>
      {categories.length === 0 ? (
        <p>Cadastre uma categoria antes de registrar a despesa.</p>
      ) : (
        <form onSubmit={submit} className="account-form">
          <label htmlFor="expense-account">Conta debitada</label>
          <select
            id="expense-account"
            value={accountId}
            onChange={(event) => setAccountId(event.target.value)}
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
          <label htmlFor="expense-category">Categoria</label>
          <select
            id="expense-category"
            value={selectedCategoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            disabled={locked}
            required
          >
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <label htmlFor="expense-description">Descrição da despesa</label>
          <input
            id="expense-description"
            maxLength={240}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            disabled={locked}
            required
          />
          <label htmlFor="expense-amount">Valor debitado (R$)</label>
          <input
            id="expense-amount"
            type="text"
            inputMode="decimal"
            maxLength={24}
            placeholder="0,00"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            disabled={locked}
            required
          />
          <label htmlFor="expense-date">Dia do débito efetivo</label>
          <input
            id="expense-date"
            type="date"
            value={effectiveDate}
            onChange={(event) => setEffectiveDate(event.target.value)}
            disabled={locked}
            required
          />
          {account && effectiveDate && effectiveDate < account.openingDate && (
            <p role="status">
              Esse dia é anterior ao marco. O registro ficará pendente, sem
              alterar o saldo nem reconhecer despesa.
            </p>
          )}
          {command.message && <p role="status">{command.message}</p>}
          {command.created && (
            <p role="status">
              Evento registrado: <code>{command.created.eventId}</code> ·{" "}
              {command.created.effectiveDate} ·{" "}
              {command.created.state === "APPLIED"
                ? "débito incluído"
                : "pendente anterior ao marco"}
            </p>
          )}
          {!command.conflict && !command.reconcileRequired && (
            <button
              type="submit"
              disabled={command.pending || command.storageUnavailable}
            >
              {command.pending
                ? "Enviando…"
                : command.uncertain
                  ? "Tentar novamente"
                  : "Registrar despesa"}
            </button>
          )}
          {command.uncertain && (
            <button
              type="button"
              className="secondary-button"
              onClick={command.discard}
            >
              Descartar tentativa e conferir movimentos
            </button>
          )}
          {command.reconcileRequired && !command.storageUnavailable && (
            <button
              type="button"
              className="secondary-button"
              onClick={command.acknowledgeReconciliation}
            >
              Conferi os movimentos
            </button>
          )}
        </form>
      )}
    </section>
  );
}
