# Contract: comandos de E2E do frontend

**Date**: 2026-12-28 | **Plan**: [../plan.md](../plan.md)

| Comando | Ferramenta | Arquivos executados | Situação |
|---------|------------|---------------------|----------|
| `npx nx e2e frontend-e2e` | Playwright | `src/*.spec.ts` | Inalterado |
| `npx nx e2e-ci frontend-e2e` | Playwright | `src/*.spec.ts` | Inalterado |
| `npx nx e2e-cypress frontend-e2e` | Cypress, sem interface | `src/e2e/**/*.cy.ts` | Novo |
| `npx nx open-cypress frontend-e2e` | Cypress, com interface | `src/e2e/**/*.cy.ts` | Novo |

## Garantias

- Nenhum comando executa testes da outra ferramenta.
- `e2e`, `e2e-ci` e `e2e-cypress` iniciam o frontend e a API quando necessário. Para `open-cypress`, a própria configuração do Cypress os inicia.
- Um cenário com falha faz o comando terminar com código diferente de zero.
- Vídeos e capturas do Cypress, quando gerados, ficam em `dist/cypress/`, fora do controle de versão.
- Os comandos das duas ferramentas não devem ser executados ao mesmo tempo, porque usam as mesmas portas.
