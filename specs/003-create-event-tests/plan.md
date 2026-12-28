# Implementation Plan: Testes E2E do Cadastro de Eventos

**Branch**: `003-create-event-tests` (ainda não criada) | **Date**: 2026-12-28 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/003-create-event-tests/spec.md` e a orientação do plano: "Configurar para permitir ter ambos Cypress e Playwright".

## Summary

O projeto `frontend-e2e` passa a ter as duas ferramentas. O Playwright mantém o target `e2e`; o Cypress ganha o target `e2e-cypress`, uma configuração própria e a pasta `src/e2e/`. Um único arquivo Cypress cobre os cenários de sucesso e de erro da tela `/event/new`. As decisões e os testes que as sustentam estão em [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 6.0; Node 24.15 ou superior

**Primary Dependencies**: `cypress` 16.7.0 e `@nx/cypress` 24.2.1, ambos de desenvolvimento. Já constam nas alterações ainda não commitadas de `package.json`, `package-lock.json` e `nx.json`, que fazem parte desta entrega

**Storage**: N/A. Os eventos ficam na memória da API

**Testing**: Cypress para os dois cenários novos; Playwright inalterado

**Target Platform**: navegador padrão do Cypress (Electron, headless), no desenvolvimento local

**Project Type**: aplicação web em monorepo Nx

**Performance Goals**: os 2 cenários em até 1 minuto, com a aplicação já em funcionamento (SC-004)

**Constraints**: somente comandos nativos do Cypress e seletores CSS convencionais; API real; nenhuma mudança na tela; `e2e` continua sendo Playwright

**Scale/Scope**: 1 arquivo de teste, 2 cenários, 1 arquivo de configuração

## Constitution Check

*GATE: avaliado antes da Phase 0 e novamente após a Phase 1.*

| Princípio | Antes | Depois | Como o desenho atende |
|-----------|-------|--------|------------------------|
| I. Contratos compartilhados | PASS | PASS | Nenhum contrato novo ou copiado |
| II. Limites entre projetos | PASS | PASS | Os testes acessam a aplicação só pelo navegador |
| III. Segurança de tipos | PASS | PASS | `strict` mantido; só são acrescentados os tipos do Cypress |
| IV. Testes | PASS | PASS | Nenhum teste existente é removido ou enfraquecido |
| V. Experiência acessível | PASS | PASS | A tela não muda |
| Ferramentas de teste | **VIOLAÇÃO** | **VIOLAÇÃO JUSTIFICADA** | Segunda ferramenta de E2E; ver Complexity Tracking |
| Dependências de runtime | PASS | PASS | Nenhuma nova |
| Tarefas pelo Nx | PASS | PASS | Execução por `nx e2e-cypress frontend-e2e` |
| Dados pessoais | PASS | PASS | Os testes usam dados fictícios de evento |

O gate passa com a violação registrada, como prevê o item 2 de "Development Workflow and Quality Gates".

## Project Structure

### Documentation (this feature)

```text
specs/003-create-event-tests/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/requirements.md
├── contracts/
│   └── e2e-commands.md
└── tasks.md             # criado por /speckit-tasks
```

### Source Code (repository root)

```text
nx.json                                  # targets do Cypress renomeados
package.json, package-lock.json          # já alterados: cypress e @nx/cypress
README.md                                # Cypress e o novo comando
apps/frontend/project.json               # serve espera a API ficar pronta

apps/frontend-e2e/
├── cypress.config.ts                    # novo
├── tsconfig.json                        # + "cypress" em types
├── playwright.config.mts                # inalterado
├── eslint.config.mjs                    # inalterado
└── src/
    ├── *.spec.ts                        # Playwright, inalterados
    └── e2e/
        └── event-registration.cy.ts     # novo
```

**Structure Decision**: as duas ferramentas ficam em `apps/frontend-e2e`, a localização pedida. O sufixo separa os testes: `.spec.ts` é Playwright e `.cy.ts` é Cypress.

## Design

1. **`nx.json`**: nas opções de `@nx/cypress/plugin`, `targetName` passa de `e2e` para `e2e-cypress` e `ciTargetName`, de `e2e-ci` para `e2e-cypress-ci`. As demais opções não mudam. Esta alteração deve vir antes da criação de `cypress.config.ts`; na ordem inversa, `e2e` deixa de executar o Playwright.
2. **`cypress.config.ts`**: usa `nxE2EPreset` com `npx nx run frontend:serve`, que também inicia a API. Define `baseUrl` como `http://localhost:4200`, `specPattern` como `src/e2e/**/*.cy.ts` e `supportFile` como `false`.
3. **`event-registration.cy.ts`**: um `describe` com `cy.visit('/event/new')` antes de cada cenário e um `it` por user story, seguindo o mapa de seletores de [data-model.md](data-model.md).
4. **Envio vazio**: `cy.get('form').submit()`, sem `force` e sem alterar o botão.
5. **`apps/frontend/project.json`**: `serve` espera `api:serve` com `waitFor: "ready"`, o que vale para as duas ferramentas. Ajuste incluído na implementação; ver o item 8 de [research.md](research.md).
6. **`README.md`**: incluir o Cypress em "Tecnologias" e o comando em "Testes". O arquivo ainda não está versionado; preservar o conteúdo atual.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Segunda ferramenta de E2E de navegador (Cypress, além do Playwright) | Pedido explícito da pessoa mantenedora em 2026-12-28: testes com Cypress e coexistência das duas ferramentas. O uso se limita à tela de Cadastro de Eventos | Usar só o Playwright, que já cobre essa tela, não atende ao pedido. Migrar tudo para o Cypress ampliaria o escopo e descartaria testes que funcionam |

Esta exceção vale somente para esta funcionalidade. Se o Cypress for usado em outras telas, a constituição deve ser emendada.
