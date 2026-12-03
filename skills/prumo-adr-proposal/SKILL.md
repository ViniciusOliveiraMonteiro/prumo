---
name: prumo-adr-proposal
description: Preparar uma proposta de ADR do Prumo quando uma regra de produto, segurança, arquitetura ou operação ainda não foi decidida. Use para análise e decisão pendente; não use para reabrir uma ADR aceita sem motivo explícito.
---

# Proposta de ADR do Prumo

Delimite a pergunta de decisão. Consulte apenas as seções relevantes do Plano Mestre, Plano de Estudos, Caderno, ADRs vizinhas, código e testes. A [ADR-030](../../docs/decisions/ADR-030-foundation-stack.md#decisão) já decidiu a stack base; opções específicas podem continuar abertas. Identifique o que está aceito, implementado ou apenas proposto, sem usar o código como aprovação de uma regra nova.

Escreva em `docs/decisions/` uma ADR com número disponível, título estável, status `proposta` e data. Inclua contexto, opções reais, critérios, escolha proposta com motivo e custo, limites do recorte, exemplos verificáveis, gate para eventual implementação e pendências. Em regra financeira, use valores e datas que permitam conferir as invariantes. Em segurança ou banco, explicite fronteiras de autorização, falhas, concorrência e evidência exigida. Use ADRs recentes como referência de profundidade, sem copiar decisões de outro recorte.

Apresente a escolha como proposta até haver aceite explícito do usuário. Uma proposta, por si só, não autoriza implementação de uma regra financeira, autenticação, isolamento de households ou uso de IA sobre dados. Se a decisão for aprovada, registre data, alcance e limites da aprovação antes de implementar.

Atualize as referências e o status, critério de aceite e próxima ação da sprint conforme `docs/documentation/GUIA_DE_MANUTENCAO.md`. Verifique links e âncoras locais e execute `git diff --check`. Na resposta, explique decisão proposta, alternativas, trade-offs e conceitos úteis para estudo.
