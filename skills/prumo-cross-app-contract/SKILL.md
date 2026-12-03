---
name: prumo-cross-app-contract
description: Alterar e validar um fluxo entre prumo-web e prumo-api quando o contrato HTTP, tipos gerados, sessão ou apresentação de dados financeiros atravessam as duas aplicações. Não use para mudança restrita a uma aplicação sem efeito no contrato.
---

# Contrato entre web e API

Localize o endpoint, o DTO e o consumidor real antes de editar. A [ADR-030](../../docs/decisions/ADR-030-foundation-stack.md#decisão) mantém autorização, regra financeira e persistência na API; a web apresenta o resultado. Consulte também a [ADR-032](../../docs/decisions/ADR-032-web-api-contract.md) e a decisão específica do fluxo. Mantenha `prumo-web/` e `prumo-api/` como aplicações separadas no mesmo monorepo.

Defina para o fluxo os dados de entrada e saída, erros, sessão e autorização, formato de dinheiro e política de cache. Se houver dados de household, verifique o comportamento de sessão ausente, revogada e de recurso de outro household; não aceite um seletor da interface como prova de autorização. Confirme no código se a chamada passa pelas portas e adapters existentes da web, sem criar um segundo lugar para a regra de domínio.

Quando o HTTP mudar, gere o contrato na raiz com `pnpm contract:generate`. Confira `contracts/openapi.json` e `prumo-web/src/lib/api/generated.ts` no diff e rode `pnpm contract:check`. Faça os testes direcionados da API e da web, mais `pnpm --filter prumo-api typecheck` e `pnpm --filter prumo-web typecheck`. Para um fluxo que depende de sessão, banco ou cache, teste o caminho integrado até o limite autorizado pelo usuário e diga qual parte ficou fora do gate.

Atualize os READMEs das aplicações e `docs/application/GUIA_DA_APLICACAO.md` apenas se descrição ou comandos mudarem. Registre o recorte e sua evidência em `docs/planning/PLANO_DE_DESENVOLVIMENTO.md`, seguindo `docs/documentation/GUIA_DE_MANUTENCAO.md`. Mudanças relevantes de autorização, backend ou banco passam por revisão independente antes de serem apresentadas como concluídas.
