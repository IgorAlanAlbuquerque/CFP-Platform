# Research: Testes E2E do Cadastro de Eventos

**Date**: 2026-12-28 | **Plan**: [plan.md](plan.md)

As decisões 1 a 6 foram testadas em uma cópia descartável do repositório, no Windows, com Cypress 16.7.0 e Nx 24.2.1.

## 1. Coexistência no Nx

- **Decision**: `e2e` e `e2e-ci` continuam do Playwright. O plugin do Cypress usa `e2e-cypress` e `e2e-cypress-ci`.
- **Rationale**: com a configuração atual de `nx.json`, ao criar `cypress.config.ts` o target `e2e` passou a executar `cypress run` e o do Playwright desapareceu, sem aviso. Com os nomes novos, os dois targets apareceram.
- **Alternatives considered**: renomear o target do Playwright quebraria o comando documentado. Um `e2e` que executasse as duas ferramentas tornaria o Cypress obrigatório nas verificações existentes.

## 2. Localização

- **Decision**: o mesmo projeto, `apps/frontend-e2e`, com os testes em `src/e2e/`.
- **Rationale**: é a localização pedida. O Playwright não lista arquivos `.cy.ts`: a listagem trouxe os mesmos 6 arquivos existentes.
- **Alternatives considered**: um projeto separado isolaria tipos e lint, mas criaria mais um projeto para um único arquivo e contrariaria o pedido.

## 3. Servidor da aplicação

- **Decision**: `nxE2EPreset` com `webServerCommands.default` igual a `npx nx run frontend:serve`.
- **Rationale**: o Nx inicia o frontend e a API antes dos testes e reaproveita um servidor já aberto. É a mesma abordagem do Playwright.
- **Alternatives considered**: `serve-static` não inicia a API nem encaminha `/api`.

## 4. Envio do formulário vazio

- **Decision**: `cy.get('form').submit()`.
- **Rationale**: o botão fica desabilitado, então um clique não envia nada. O comando dispara o evento de envio, a tela marca os campos e exibe as quatro mensagens.
- **Alternatives considered**: `click({ force: true })` em um botão desabilitado não representa uma ação real nem dispara o envio. Focar e sair de cada campo exibe as mensagens, mas não testa o envio.

## 5. Arquivo de suporte

- **Decision**: `supportFile: false`.
- **Rationale**: não há comandos personalizados, e o pedido restringe a sintaxe aos comandos nativos.
- **Alternatives considered**: criar `src/support/e2e.ts` vazio só acrescentaria um arquivo sem uso.

## 6. Tipos e lint

- **Decision**: acrescentar `cypress` a `types` em `tsconfig.json`; não alterar o ESLint.
- **Rationale**: a verificação de tipos passou com os testes das duas ferramentas. O lint terminou sem erros, com os 2 avisos que já existiam em testes do Playwright. Estes importam `expect` e `test` explicitamente e não usam os globais do Cypress.
- **Alternatives considered**: um `tsconfig` separado e `eslint-plugin-cypress` acrescentariam configuração e dependência sem necessidade atual.

## 7. Cache do Nx

- **Decision**: manter o cache padrão e usar `--skip-nx-cache` quando a execução real precisar ser comprovada.
- **Rationale**: o Nx guarda o resultado de `e2e-cypress`. Sem a opção, repetir o comando pode apenas reapresentar o resultado anterior, o que invalidaria a SC-001.

## 8. Espera pela API (incluída na implementação)

- **Decision**: em `apps/frontend/project.json`, `serve` depende de `api:serve` com `waitFor: "ready"`.
- **Rationale**: `frontend:serve` era considerado pronto antes de a API responder. Na verificação inicial, o Playwright começou cerca de 20 s antes da API e 10 dos 138 testes falharam com `502`; com a API já no ar, os 138 passaram. O cenário de sucesso do Cypress correria o mesmo risco. A correção na origem atende às duas ferramentas e a `nx serve frontend`.
- **Alternatives considered**: declarar a espera somente em `e2e-cypress` foi a primeira solução, substituída porque não corrigia o Playwright.

## Riscos


- **Portas**: Cypress e Playwright usam as portas 4200 e 3000. Execute um de cada vez.
- **Limite da API**: a API aceita até 1.000 eventos por execução. Cada execução do Cypress cadastra um; reiniciar o servidor zera a contagem.
- **Navegador**: o Cypress marca o Electron, seu navegador padrão, como obsoleto. Se for removido, usar `--browser chrome`.
