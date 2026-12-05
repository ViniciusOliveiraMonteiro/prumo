"use client";

import { useState, type FormEvent } from "react";
import { browserCreateCategoryClient } from "../../lib/api/browser-finance";
import { categoryInput } from "../../lib/finance/expense-input";
import { useCreateFinanceCommand } from "./useCreateFinanceCommand";

export function CategoryCreateForm({ householdId }: { householdId: string }) {
  const [name, setName] = useState("");
  const command = useCreateFinanceCommand(
    "category",
    householdId,
    browserCreateCategoryClient.create,
  );
  const locked =
    command.pending || command.uncertain || command.reconcileRequired;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void command.submit(categoryInput(name), (created) => {
      setName("");
      // The server refresh includes the new category for the expense selector.
      void created;
    });
  }

  return (
    <section aria-labelledby="create-category-title" className="create-account">
      <h2 id="create-category-title">Cadastrar categoria de despesa</h2>
      <form onSubmit={submit} className="account-form">
        <label htmlFor="category-name">Nome da categoria</label>
        <input
          id="category-name"
          maxLength={80}
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={locked}
          required
        />
        {command.message && <p role="status">{command.message}</p>}
        {command.created && (
          <p role="status">
            Categoria registrada: {command.created.name} ·{" "}
            <code>{command.created.id}</code>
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
                : "Cadastrar categoria"}
          </button>
        )}
        {command.uncertain && (
          <button
            type="button"
            className="secondary-button"
            onClick={command.discard}
          >
            Descartar tentativa e conferir categorias
          </button>
        )}
        {command.reconcileRequired && !command.storageUnavailable && (
          <button
            type="button"
            className="secondary-button"
            onClick={command.acknowledgeReconciliation}
          >
            Conferi as categorias
          </button>
        )}
      </form>
    </section>
  );
}
