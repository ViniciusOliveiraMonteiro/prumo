import Link from "next/link";
import { formatCents, readFinances } from "../../lib/finance/read-finances";
import { serverReadClient } from "../../lib/api/session";
import { AccountCreateForm } from "./AccountCreateForm";
import { IncomeCreateForm } from "./IncomeCreateForm";
import { CategoryCreateForm } from "./CategoryCreateForm";
import { ExpenseCreateForm } from "./ExpenseCreateForm";
import type { components } from "../../lib/api/generated";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{
    household?: string;
    date?: string;
    account?: string;
    cursor?: string;
  }>;
};

export default async function FinancePage({ searchParams }: Props) {
  const params = await searchParams;
  const data = await readFinances(
    serverReadClient(),
    params.household,
    params.date,
  );
  type MovementPage = components["schemas"]["MovementPageResponse"];
  const selectedAccount =
    data.kind === "ready"
      ? (data.accounts.find(({ account }) => account.id === params.account)
          ?.account ?? data.accounts[0]?.account)
      : undefined;
  type Category = components["schemas"]["CategoryResponse"];
  const [movementResult, categoryResult] = await Promise.all([
    data.kind === "ready" && data.household && selectedAccount
      ? serverReadClient().get<MovementPage>(
          `/api/households/${data.household.id}/accounts/${selectedAccount.id}/movements?limit=100${params.cursor && params.account === selectedAccount.id ? `&cursor=${encodeURIComponent(params.cursor)}` : ""}`,
        )
      : null,
    data.kind === "ready" && data.household
      ? serverReadClient()
          .get<Category[]>(
            `/api/households/${data.household.id}/expense-categories`,
          )
          .catch(() => ({ status: 503, data: null }))
      : null,
  ]);
  const movements = movementResult?.data ?? null;
  const categories = categoryResult?.data ?? null;
  const nextParams = new URLSearchParams();
  if (data.kind === "ready" && data.household)
    nextParams.set("household", data.household.id);
  if (data.kind === "ready" && data.date) nextParams.set("date", data.date);
  if (selectedAccount) nextParams.set("account", selectedAccount.id);
  if (movements?.nextCursor) nextParams.set("cursor", movements.nextCursor);

  if (
    data.kind === "signed-out" ||
    movementResult?.status === 401 ||
    categoryResult?.status === 401
  ) {
    return (
      <main className="finance-page">
        <h1>Finanças</h1>
        <p>Entre para ver as contas do seu household.</p>
        <Link href="/entrar">Entrar</Link>
      </main>
    );
  }
  if (
    data.kind === "error" ||
    (movementResult && movementResult.data === null)
  ) {
    return (
      <main className="finance-page">
        <h1>Finanças</h1>
        <p>Não foi possível consultar suas contas agora.</p>
      </main>
    );
  }

  return (
    <main className="finance-page">
      <header className="finance-header">
        <div>
          <span className="eyebrow">Prumo</span>
          <h1>Finanças</h1>
        </div>
        <Link href="/conta">Minha conta</Link>
      </header>

      {data.households.length === 0 ? (
        <p>Você ainda não participa de um household.</p>
      ) : (
        <>
          <nav aria-label="Households" className="household-list">
            {data.households.map((household) => (
              <Link
                key={household.id}
                href={`/financas?household=${encodeURIComponent(household.id)}`}
                aria-current={
                  data.household?.id === household.id ? "page" : undefined
                }
              >
                {household.name}
              </Link>
            ))}
          </nav>
          {data.household ? (
            <section aria-labelledby="accounts-title">
              <h2 id="accounts-title">Contas de {data.household.name}</h2>
              <form action="/financas" method="get" className="date-form">
                <input
                  type="hidden"
                  name="household"
                  value={data.household.id}
                />
                <label htmlFor="balance-date">Saldo em</label>
                <input
                  id="balance-date"
                  name="date"
                  type="date"
                  defaultValue={data.date ?? ""}
                  required
                />
                <button type="submit">Consultar</button>
              </form>
              {data.invalidDate && <p role="alert">Informe uma data válida.</p>}
              {data.accounts.length === 0 ? (
                <p>Este household ainda não tem contas.</p>
              ) : (
                <ul className="account-list">
                  {data.accounts.map(({ account, balance }) => (
                    <li key={account.id}>
                      <div>
                        <strong>{account.name}</strong>
                        <small>Marco: {account.openingDate}</small>
                      </div>
                      {balance ? (
                        balance.calculable && balance.balanceCents !== null ? (
                          <span>
                            {formatCents(balance.balanceCents)}
                            {balance.negativeBalance && " · saldo negativo"}
                          </span>
                        ) : (
                          <span>Saldo não calculável antes do marco</span>
                        )
                      ) : (
                        <span>Selecione uma data para consultar o saldo.</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {data.household.role !== "VIEWER" && (
                <>
                  <AccountCreateForm
                    key={data.household.id}
                    householdId={data.household.id}
                  />
                  {categories && (
                    <CategoryCreateForm
                      key={data.household.id}
                      householdId={data.household.id}
                    />
                  )}
                </>
              )}
              {categoryResult && categories === null && (
                <p role="alert">
                  Não foi possível consultar as categorias agora. Contas e
                  movimentos continuam disponíveis.
                </p>
              )}
              {categories && (
                <section
                  aria-labelledby="categories-title"
                  className="create-account"
                >
                  <h2 id="categories-title">Categorias e conferência</h2>
                  <p>
                    Atualize a página para conferir uma tentativa incerta de
                    cadastro. Nomes iguais podem identificar categorias
                    distintas.
                  </p>
                  {categories.length === 0 ? (
                    <p>Nenhuma categoria cadastrada.</p>
                  ) : (
                    <ul>
                      {categories.map((category) => (
                        <li key={category.id}>
                          {category.name} · <code>{category.id}</code>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}
              {data.accounts.length > 0 && (
                <>
                  {data.household.role !== "VIEWER" && (
                    <>
                      <IncomeCreateForm
                        key={data.household.id}
                        householdId={data.household.id}
                        accounts={data.accounts.map(({ account }) => account)}
                      />
                      {categories && (
                        <ExpenseCreateForm
                          key={data.household.id}
                          householdId={data.household.id}
                          accounts={data.accounts.map(({ account }) => account)}
                          categories={categories}
                        />
                      )}
                    </>
                  )}
                  <section
                    aria-labelledby="movements-title"
                    className="create-account"
                  >
                    <h2 id="movements-title">Movimentos e conferência</h2>
                    <p>
                      Use Consultar movimentos para obter uma leitura nova da
                      conta e percorra as páginas antes de descartar uma
                      tentativa incerta. Uma linha ausente não comprova que o
                      envio falhou. A ordem abaixo é de registro para movimentos
                      do mesmo dia.
                    </p>
                    <form action="/financas" method="get" className="date-form">
                      <input
                        type="hidden"
                        name="household"
                        value={data.household.id}
                      />
                      {data.date && (
                        <input type="hidden" name="date" value={data.date} />
                      )}
                      <label htmlFor="movement-account">
                        Conta para conferir
                      </label>
                      <select
                        id="movement-account"
                        name="account"
                        defaultValue={selectedAccount?.id}
                      >
                        {data.accounts.map(({ account }) => (
                          <option key={account.id} value={account.id}>
                            {account.name}
                          </option>
                        ))}
                      </select>
                      <button type="submit">Consultar movimentos</button>
                    </form>
                    {!movements ? (
                      <p role="alert">
                        Não foi possível consultar os movimentos desta conta.
                      </p>
                    ) : (
                      <>
                        {movements.items.length === 0 ? (
                          <p>Nenhum movimento nesta página.</p>
                        ) : (
                          <ul className="account-list">
                            {movements.items.map((item) => (
                              <li key={item.movementId}>
                                <div>
                                  <strong>
                                    {item.type === "DIRECT_EXPENSE"
                                      ? "Despesa"
                                      : item.type === "RECEIVED_INCOME"
                                        ? "Receita"
                                        : "Movimento"}
                                    : {item.description}
                                  </strong>
                                  <small>
                                    {item.effectiveDate} · ordem de registro{" "}
                                    {item.sequence}
                                  </small>
                                  <small>Evento: {item.eventId}</small>
                                  {item.categoryId && (
                                    <small>
                                      Categoria:{" "}
                                      {categories?.find(
                                        (category) =>
                                          category.id === item.categoryId,
                                      )?.name ?? item.categoryId}
                                    </small>
                                  )}
                                </div>
                                <span>
                                  {formatCents(item.movementAmountCents)} ·{" "}
                                  {item.state === "APPLIED"
                                    ? "incluído"
                                    : "pendente anterior ao marco"}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                        {movements.nextCursor ? (
                          <Link href={`/financas?${nextParams.toString()}`}>
                            Próxima página de movimentos
                          </Link>
                        ) : (
                          <p>
                            Fim da lista nesta leitura. Registros retroativos
                            durante a paginação exigem reiniciar a consulta.
                          </p>
                        )}
                      </>
                    )}
                  </section>
                </>
              )}
            </section>
          ) : (
            <p>Selecione um household para ver as contas.</p>
          )}
        </>
      )}
    </main>
  );
}
