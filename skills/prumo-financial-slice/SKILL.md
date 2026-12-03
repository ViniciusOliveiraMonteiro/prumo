---
name: prumo-financial-slice
description: Delimitar e implementar um recorte de regra financeira do Prumo, com invariantes de dinheiro, decisão existente, testes e documentação. Use em mudanças de contas, transações, saldos, transferências, cartões ou orçamento; não use para ajustes puramente visuais.
---

# Recorte financeiro do Prumo

Comece pelo comportamento pedido e pelo estado implementado. Leia só as seções pertinentes do [Plano Mestre](../../PLANO_MESTRE_GESTAO_FINANCEIRA_DOMESTICA.md), do [Plano de Estudos](../../PLANO_DE_ESTUDOS_APLICADO.md), do [Caderno](../../CADERNO_DE_ESTUDOS_APLICADO.md), das ADRs em `docs/decisions/` e dos exemplos em `docs/domain/`. Use `docs/domain/glossary.md` para manter os termos consistentes.

Antes de escrever a regra, identifique a ADR aceita que cobre o caso e seus limites. Quando faltar decisão, explicite a pendência e prepare uma proposta de ADR; não transforme uma hipótese em comportamento aprovado. O usuário decide o novo recorte quando a decisão exigir aprovação.

Descreva o efeito do evento em três planos, quando aplicável: classificação econômica, movimento de conta e obrigação ou trânsito. Use BRL em centavos inteiros e confira, com um exemplo numérico, conservação dos valores e ausência de dupla contagem. Inclua datas efetivas, versão vigente, correção, idempotência e isolamento por household conforme as ADRs pertinentes; não presuma que toda operação usa os mesmos estados ou limites.

Implemente no lado que possui a regra, a API, mantendo o contrato explícito se a web for afetada. Escolha testes que provem o caso delimitado e uma regressão adjacente. Para persistência ou autorização, cubra falha atômica, retry, concorrência e acesso entre households na medida em que o fluxo os alcance. Execute os checks direcionados de `prumo-api/` e, se houver mudança HTTP, siga [`prumo-cross-app-contract`](../prumo-cross-app-contract/SKILL.md).

Registre decisão, implementação, evidência, limites e próxima ação nas fontes indicadas por `docs/documentation/GUIA_DE_MANUTENCAO.md` e no quadro da sprint. Peça revisão independente conforme `docs/collaboration/agents.md` quando o recorte for de risco relevante. Na entrega, distinga claramente teste local, CI e gate externo.
