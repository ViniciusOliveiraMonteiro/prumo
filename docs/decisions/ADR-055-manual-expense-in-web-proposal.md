# ADR-055: despesa direta e categoria na web privada

- **Status:** recorte aprovado pelo usuário em 2026-12-05, implementado localmente e aprovado na CI; uso externo pendente
- **Data:** 2026-12-05
- **Escopo proposto:** cadastrar categoria mínima e registrar despesa já debitada em `/financas`, usando a API existente, sem mudar contrato HTTP ou regra financeira

## Pergunta e contexto

Qual comando deve seguir a [receita manual na web](ADR-054-manual-income-in-web-proposal.md#escolha-proposta)? A [ADR-048](ADR-048-first-manual-expense-proposal.md#proposta-delimitada-para-decisão) já aprovou e implementou na API a categoria por household e a despesa direta. A Sprint 5 ainda não permite lançar saídas pela interface. A lista atual de movimentos já recebe tipo, estado, valor assinado e `categoryId`; a web precisa apresentar o débito como saída e permitir sua conferência.

## Alternativas

| Próximo recorte | Ganho | Custo ou limite |
|---|---|---|
| Despesa direta com cadastro de categoria | Completa entrada e saída de consumo na interface, usando endpoints e saldo existentes | Exige duas intenções idempotentes distintas e apresentação correta de categoria e saldo negativo |
| Transferência confirmada | Exercita duas contas e valor em trânsito sem classificar renda ou despesa | Requer duas datas, dois saldos e conferência de par; é um fluxo maior |
| Revisão do marco | Permite corrigir valor ou data e promover pendências | Exige versão esperada e explicar efeitos retroativos antes da confirmação |

## Escolha proposta

**Aprovação em 2026-12-05:** o usuário aprovou o recorte de categoria e despesa direta na web com os limites e gates abaixo. A aprovação não abrange mudança do contrato HTTP, correção de despesas nem uso externo.

Oferecer a `OWNER` e `MEMBER` o cadastro de uma categoria mínima com nome e o registro de uma despesa de consumo **já debitada** de uma conta do mesmo household. Consultar categorias para todos os papéis com `finance:read`; `VIEWER` vê as categorias e movimentos, mas não recebe formulários de escrita. Uma categoria recém-criada pode ser selecionada para a despesa depois da confirmação de sua criação. Cada POST tem sua própria chave `Idempotency-Key` UUID e sua própria tentativa incerta; confirmar a categoria não autoriza repetir automaticamente uma despesa.

O formulário de despesa exige conta, categoria, descrição, valor positivo em reais e dia civil do débito efetivo, informado explicitamente. Converter valor em centavos inteiros canônicos sem ponto flutuante ou arredondamento, conforme a ADR-048. Não oferecer dia de compra, pagamento futuro, compra no cartão, reembolso, divisão entre categorias nem correção de evento neste recorte. Informar que uma data anterior ao marco ficará `PENDING_PRE_OPENING`, sem efeito em saldo ou despesa até revisão do marco. Exibir `APPLIED` como débito e atualizar o saldo na data selecionada, inclusive seu alerta `negativeBalance`; não calcular o saldo na web.

Usar `GET/POST /api/households/{householdId}/expense-categories` e `POST /api/households/{householdId}/transactions/expenses` pelos adapters da web, sob a mesma origem. A API permanece autoridade para autorização, existência de conta/categoria e efeito financeiro. Uma categoria de outro household deve resultar em `404` sem exposição de seu nome. Na lista paginada de movimentos, distinguir `DIRECT_EXPENSE` de `RECEIVED_INCOME`, mostrar o sinal do movimento, estado, dia, `eventId` e categoria resolvida pelo ID da lista do household; quando o nome não puder ser resolvido, mostrar o ID e não inventar classificação. A continuação explícita e a conferência de tentativa incerta da ADR-054 permanecem disponíveis.

Para cada POST, preservar payload normalizado e chave enquanto a tentativa estiver montada. Em resposta de rede incerta ou `5xx`, permitir retry manual idêntico; ao desmontar, manter marcador de tentativa incerta sem dados financeiros nem chave no armazenamento da aba, antes do envio. Falha de armazenamento impede o POST. Ao trocar household ou recarregar, exigir conferência da categoria ou do movimento antes de iniciar outra intenção correspondente; não interpretar ausência na primeira página como prova de falha. `400` pede correção, `401` leva ao login, `403` informa falta de permissão, `404` indica recurso indisponível e `409` exige conferir a tentativa. Não colocar descrição, valor ou categoria nominal em URL ou logs.

## Exemplo verificável

Conta A abre em 01/02/2026 com R$ 100,00. A categoria “Mercado” pertence ao mesmo household. Despesa de R$ 130,00 debitada em 02/02/2026 cria um único movimento de `-13000`, classifica R$ 130,00 de despesa em fevereiro e mostra saldo de R$ -30,00 e `negativeBalance: true` em 02/02. Retry com a mesma chave não cria segundo débito. Um débito alegado em 31/01/2026 aparece como `PENDING_PRE_OPENING` e não altera saldo nem despesa reconhecida. Conta B não muda. Uma categoria de outro household não pode ser usada.

## Gate antes da implementação

1. Confirmar no contrato gerado e no código as respostas de categoria, despesa, movimentos e saldo; manter web e API sincronizadas sem alterar HTTP por conveniência da tela.
2. Testar normalização de nome, descrição, dia civil e centavos, inclusive zero, negativo, excesso de casas e teto; verificar aviso anterior ao marco, débito assinado e alerta de saldo negativo.
3. Testar chaves independentes de categoria e despesa, resposta perdida, retry idêntico, conflito, troca de conta/categoria/household, desmontagem, recarga e storage indisponível. A conferência deve alcançar páginas posteriores de movimentos e categorias do household correto.
4. No E2E navegador → proxy HTTPS → NestJS → PostgreSQL local, cobrir criação de categoria, débito único após resposta perdida, pendência, saldo negativo, `VIEWER`, sessão revogada, recurso de outro household, erros e `no-store`. Rodar checks direcionados de web/API, `contract:check` e revisão independente de autorização, idempotência e apresentação financeira. Atualizar README web, guia e quadro na implementação.

## Limites e conceitos para estudo

RLS nas tabelas reais, proxy/cache de staging e fuso de produto permanecem gates separados antes de uso externo. Correção de categoria ou despesa, operação ainda não debitada, orçamento e transferência exigem decisões próprias. Conceitos: classificação econômica do evento, movimento de caixa assinado, identidade de categoria por household e idempotência de intenções distintas.

## Implementação local em 2026-12-05

`/financas` consulta as categorias do household, permite criá-las a `OWNER`/`MEMBER` e oferece despesa direta quando há conta e categoria. A lista de movimentos distingue receita e despesa, apresenta o valor assinado e resolve o nome da categoria somente pela lista do household selecionado. Cada formulário mantém chave e payload próprios durante retry, grava marcador sem dados financeiros antes do POST e bloqueia nova intenção após resposta incerta até conferência. A confirmação da despesa atualiza movimentos e saldo na data escolhida; data anterior ao marco permanece pendente. A conferência de tentativas antigas recarrega a página para descartar estado local de um POST ainda pendente.

**Evidência local:** typecheck, lint e build da web, typecheck/lint da API, `contract:check`, formatação e seis testes de integração web passaram. O E2E HTTPS com Chromium no contêiner Playwright, NestJS e PostgreSQL locais passou (1/1). Cobriu categoria e despesa com resposta perdida e retry da mesma chave, débito único assinado, saldo negativo, pendência anterior ao marco, erros `400/404/409`, falhas de escrita e leitura no armazenamento da aba, troca de household durante POST pendente de despesa e recarga para conferência, `VIEWER`, sessão revogada e cabeçalhos `no-store`. O teste sintético preservou contas e movimentos quando a leitura de categorias retornou `404` ou perdeu a conexão; o E2E sem navegador também passou. A revisão independente apontou dois defeitos médios: falha de categorias escondia toda a página financeira e falha de leitura do storage ainda permitia retry incerto. Ambos foram corrigidos e cobertos nos testes; a releitura independente não encontrou defeito material residual. O [run 36 da CI](https://github.com/ViniciusOliveiraMonteiro/prumo/actions/runs/47557985745) passou no commit `0fa8176`, incluindo E2E, banco, contrato, build e integração web.
