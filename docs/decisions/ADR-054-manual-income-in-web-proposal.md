# ADR-054: receita manual na web privada

- **Status:** recorte aprovado pelo usuário em 2026-12-03, implementado localmente e aprovado na CI; uso externo pendente
- **Data:** 2026-11-25
- **Escopo proposto:** próximo comando financeiro em `/financas`, usando a API de receita da ADR-047 e o padrão de sessão da ADR-053; sem alterar o contrato HTTP ou a regra de saldo

## Pergunta e contexto

Qual comando deve seguir a abertura de conta na web, e como a interface deve tratar uma receita cuja confirmação se perde? A [ADR-053](ADR-053-first-financial-command-in-web-proposal.md#escolha-proposta) aprovou a primeira escrita web, com chave idempotente mantida enquanto o formulário está aberto e marcador de tentativa incerta na aba. A [ADR-047](ADR-047-first-manual-income-and-balance-proposal.md#decisão-delimitada) já aprova `POST /api/households/{householdId}/transactions/income`, a leitura de evento e movimentos e o saldo diário. A API e o OpenAPI implementam essas rotas; a web ainda não oferece receita, despesa ou transferência.

A receita é um novo evento, distinto do marco inicial. Ela exige conta existente, valor positivo, descrição e dia efetivo informado pela pessoa. Antes do marco da conta, a API a mantém `PENDING_PRE_OPENING`, sem alterar saldo nem reconhecer receita até a revisão do marco. A web precisa mostrar essa diferença sem calcular saldo ou inferir competência.

## Alternativas

| Próximo comando | Ganho | Custo ou risco |
|---|---|---|
| Receita recebida | Usa uma conta recém-criada e o contrato existente; demonstra movimento, pendência e saldo por dia | Requer leitura explicável para conferir resposta incerta e cuidado com data anterior ao marco |
| Despesa direta | Mostra o gasto cotidiano e saldo negativo possível | Exige selecionar ou criar categoria, ampliando a interação de escrita |
| Transferência | Exercita dois saldos e valor em trânsito | Exige duas contas, duas datas e estados que não cabem bem no primeiro movimento da web |
| Revisão do marco | Resolve erro na primeira conta e pendências | Exige motivo, versão esperada e apresentação das consequências retroativas |

## Escolha proposta

**Aprovação em 2026-12-03:** o usuário aprovou registrar receita recebida na web privada com os limites e gates desta ADR. A aprovação não abrange correção de receita, mudança do contrato HTTP ou uso externo.

Adicionar **registrar receita recebida** para `OWNER` e `MEMBER` de um household com conta. O formulário pede conta, descrição, valor positivo em reais e dia civil efetivo explícito. Não sugerir data a partir do fuso do navegador. Mostrar o marco da conta selecionada e avisar, antes do envio, quando o dia informado for anterior a ele: a API aceitará o registro como pendente, sem efeito no saldo ou na receita. A validação e a autorização finais continuam na API; `VIEWER` não vê o formulário. Não oferecer categoria, recorrência, importação ou revisão do evento neste recorte.

A web normaliza a entrada monetária para uma string canônica de centavos sem `Number` nem arredondamento, dentro do limite positivo da ADR-047. Envia `accountId`, `amountCents`, `currency: "BRL"`, `effectiveDate` e `description` pelo `POST` da mesma origem com `Idempotency-Key` UUID. A porta e o adapter HTTP seguem a separação da [ADR-035](ADR-035-code-organization.md#decisão); a web não cria uma segunda regra financeira. Preservar uma chave para o mesmo payload normalizado, household e conta enquanto a tentativa estiver montada. Em falha de rede ou `5xx`, manter os dados e a chave para retry manual idêntico; não editar a tentativa incerta antes de reconciliar. O formulário deve persistir um marcador sem descrição, valor, data ou chave antes do POST, falhando fechado se o armazenamento da aba estiver indisponível. Ao desmontar uma tentativa incerta, o marcador bloqueia novo envio daquela intenção até conferência. Não fazer retry automático entre recargas nem apresentar a ausência de uma linha como prova de que o POST falhou.

Para permitir a conferência, apresentar na web os movimentos da conta selecionada, inclusive os pendentes, com paginação ou continuação explícita, `eventId`, dia, valor, estado e rótulo de ordem de registro. O detalhe do evento pode ser consultado pelo endpoint existente para confirmar a descrição. Não apresentar uma lista truncada como completa; se a pessoa precisar verificar uma tentativa incerta, fornecer caminho para consultar a conta e o período relevantes antes de iniciar outra intenção. Uma confirmação `201` mostra `APPLIED` como entrada incluída no dia efetivo ou `PENDING_PRE_OPENING` como registro pendente, sem chamar ambos de saldo atualizado. Atualizar a leitura de saldo na data selecionada e a lista de movimentos após confirmação.

`400` pede correção; `401` leva ao login; `403` informa falta de permissão; `404` informa que household ou conta não está disponível; `409` pede conferência da tentativa antes de outra chave. Falhas de rede e `5xx` são incertas. Não incluir descrição ou valor em URL, logs de cliente ou marcador. As rotas financeiras da API respondem com `Cache-Control: no-store`, e a página financeira da web continua com `private, no-store`. O seletor da web é apenas apresentação: membership e conta são revalidadas pelo NestJS em cada chamada.

## Exemplo verificável

Conta A tem marco de R$ 2.000,00 em 01/02/2026. Uma receita de R$ 200,00 efetiva em 02/02/2026, enviada em outra data, cria um evento e movimento `+20000`; o saldo de A no fim de 02/02 é R$ 2.200,00, e o mês econômico da receita é fevereiro. Um retry com a mesma chave não cria segunda entrada. Se o dia informado for 31/01/2026, a resposta e a lista mostram `PENDING_PRE_OPENING`; o saldo de 02/02 permanece R$ 2.000,00 e não há receita reconhecida. A conta B não muda nos dois casos. A web deve exibir esses estados retornados pela API, sem refazer as contas.

## Gate antes da implementação web

1. Confirmar no código o formato da resposta de criação, do detalhe de evento e da paginação de movimentos; definir a apresentação da conferência sem alterar o contrato por conveniência da tela. Se a API atual não bastar, revisar esta proposta e o contrato antes de implementar.
2. Testar conversão exata de valor positivo, zero e negativo rejeitados, formato inválido, excesso de casas e limite da ADR-047; testar dia civil e descrição normalizada. Verificar o aviso de data anterior ao marco e o estado retornado, sem transformar o aviso em rejeição.
3. Testar no hook retry com mesma chave e payload, conflito, edição/troca de conta e household, resposta perdida, desmontagem e armazenamento indisponível. Uma tentativa incerta não deve gerar segunda intenção silenciosa.
4. No fluxo navegador → `/api` → NestJS → PostgreSQL local, confirmar um único evento após resposta perdida e retry, saldo e lista coerentes para `APPLIED` e `PENDING_PRE_OPENING`, `VIEWER`, sessão revogada, household externo, `no-store` e erros relevantes. Rodar checks web, API, `contract:check` e revisão independente de autorização, idempotência e apresentação financeira. Atualizar README web, guia e quadro na implementação.

## Implementação local em 2026-12-03

`/financas` oferece o formulário apenas a `OWNER`/`MEMBER`, mostra o marco da conta selecionada, avisa sobre o dia anterior ao marco e consulta movimentos aplicados ou pendentes por conta em páginas de até 100, com continuação explícita. A web converte reais em centavos inteiros exatos, preserva a mesma chave e payload no retry da tentativa montada e grava somente um marcador sem dados financeiros na aba antes do POST. Uma resposta incerta bloqueia edição e exige retry idêntico ou consulta nova dos movimentos; a troca de household ou recarga conserva o bloqueio até a conferência. A criação confirmada atualiza a conta selecionada e a leitura do saldo na data escolhida.

**Evidência local:** `pnpm --filter prumo-web typecheck`, `lint` e `build`, `pnpm --filter prumo-api typecheck` e `lint`, `pnpm format:check`, `pnpm contract:check` e cinco testes web passaram. O teste web percorreu duas páginas sintéticas de movimentos e ocultou dados anteriores quando a leitura de movimentos retornou `404`. O E2E `https-proxy.e2e-spec.ts` passou (1/1) em Chromium no contêiner Playwright, com Next.js, proxy HTTPS, NestJS e PostgreSQL locais. Cobriu resposta perdida seguida de retry com a mesma chave e um único movimento, saldo atualizado, pendência anterior ao marco sem efeito no saldo, navegação durante POST, consulta nova para conferência, falha de escrita e leitura do storage, `400/404/409`, sessão revogada, `VIEWER`, duas sessões, household externo e cabeçalhos sem cache. A revisão independente e a releitura do E2E ampliado não encontraram defeito material; a lacuna de segunda página foi coberta depois no teste web sintético. O [run 35 da CI](https://github.com/ViniciusOliveiraMonteiro/prumo/actions/runs/47196516421) concluiu com sucesso no commit `80b57c7` em 2026-12-03. Proxy/cache de staging ainda não foi conferido.

## Limites e conceitos para estudo

O proxy/cache de staging, fuso de produto e RLS nas tabelas financeiras reais seguem gates separados antes de uso externo. Recuperar automaticamente a chave após recarga ou entre abas, detectar duplicatas entre intenções diferentes e corrigir uma receita são decisões próprias. Conceitos: idempotência de pedido, resposta ambígua, evento versus movimento, pendência anterior ao marco e saldo derivado por dia.
