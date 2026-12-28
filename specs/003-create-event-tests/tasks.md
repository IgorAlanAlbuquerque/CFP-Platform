---

description: "Lista de tarefas dos testes E2E do cadastro de eventos"
---

# Tasks: Testes E2E do Cadastro de Eventos

**Input**: Design documents from `/specs/003-create-event-tests/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: Os testes E2E são a própria entrega; não há testes adicionais. Como a tela já existe, cada cenário passa ao ser criado, e sua capacidade de falhar é comprovada com alterações temporárias.

**Organization**: Tarefas agrupadas por história de usuário, em ordem de prioridade.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode ser executada em paralelo (arquivos diferentes, sem depender de tarefa incompleta)
- **[Story]**: história de usuário atendida (US1, US2)
- Caminhos relativos à raiz do workspace

**Em todas as execuções E2E**: definir `$env:CFP_DATABASE_PATH = "tmp/e2e.sqlite"`, manter as portas 3000 e 4200 livres ou com o servidor da própria validação, e nunca executar Cypress e Playwright ao mesmo tempo.

---

## Phase 1: Setup

**Purpose**: confirmar as dependências e o ponto de partida

- [X] T001 Confirmar que `cypress` e `@nx/cypress` constam em `package.json` e `package-lock.json` (alterações já existentes e não commitadas, a preservar); executar `npm ci` somente se faltarem em `node_modules`, e depois `npx cypress install` e `npx playwright install`
- [X] T002 Registrar o ponto de partida antes de qualquer mudança: executar `npx nx run-many -t lint test build` e `npx nx e2e frontend-e2e --skip-nx-cache`, este último definido por `apps/frontend-e2e/playwright.config.mts`, e anotar o total de testes aprovados e qualquer falha já existente (SC-005) — Resultado: 67, 91 e 89 testes aprovados e 6 avisos de lint; Playwright com 10 de 138 falhas em partida fria (API não pronta) e 138 aprovados com a API no ar

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: permitir que Cypress e Playwright coexistam em `frontend-e2e`

**⚠️ CRITICAL**: nenhuma história começa antes do fim desta fase. T003 deve vir antes de T005; na ordem inversa, o Cypress substitui o target `e2e` do Playwright sem aviso

- [X] T003 Em `nx.json`, nas opções de `@nx/cypress/plugin`, trocar `targetName` de `e2e` para `e2e-cypress` e `ciTargetName` de `e2e-ci` para `e2e-cypress-ci`; não mudar `openTargetName`, `componentTestingTargetName` nem o plugin do Playwright
- [X] T004 [P] Em `apps/frontend-e2e/tsconfig.json`, acrescentar `"cypress"` a `compilerOptions.types`, mantendo `"node"` e as opções de `strict`
- [X] T005 Criar `apps/frontend-e2e/cypress.config.ts` com `defineConfig` de `cypress` e, em `e2e`, `...nxE2EPreset(__filename, { webServerCommands: { default: 'npx nx run frontend:serve' } })` de `@nx/cypress/plugins/cypress-preset`, seguido de `baseUrl: 'http://localhost:4200'`, `specPattern: 'src/e2e/**/*.cy.ts'` e `supportFile: false` (depende de T003)
- [X] T006 Executar `npx nx show project frontend-e2e --json` e confirmar os comandos de [contracts/e2e-commands.md](contracts/e2e-commands.md): `e2e` executa `playwright test`, `e2e-cypress` executa `cypress run`, e `e2e-ci` e `open-cypress` existem (depende de T004 e T005)

**Checkpoint**: os targets das duas ferramentas existem e o `e2e` continua sendo do Playwright

---

## Phase 3: User Story 1 - Comprovar que um evento válido é cadastrado (Priority: P1) 🎯 MVP

**Goal**: verificar automaticamente a jornada principal do cadastro

**Independent Test**: executar somente este cenário e conferir que passa; remover a confirmação da tela e conferir que falha

- [X] T007 [US1] Criar `apps/frontend-e2e/src/e2e/event-registration.cy.ts` com um `describe` da tela de Cadastro de Evento, `beforeEach` com `cy.visit('/event/new')` e o cenário de sucesso: preencher `#nome` com "Centro de Convenções", `#endereco` com "Rua das Flores, 100", `#capacidade` com "500" e `#data` com "2030-05-20"; verificar que `button[type="submit"]` está habilitado e clicar nele; verificar que `#success-title` está visível com "Evento cadastrado", que `strong` contém o nome informado e que `form` não existe. Usar só comandos nativos do Cypress e a API real, sem `cy.intercept` (FR-001 a FR-004, FR-009)
- [X] T008 [US1] Executar `npx nx e2e-cypress frontend-e2e --skip-nx-cache --output-style=static` e confirmar `1 passing`
- [X] T009 [US1] Remover temporariamente o título `#success-title` de `apps/frontend/src/app/event/event-page.html`, executar o Cypress, confirmar que o cenário falha e desfazer a alteração; conferir que `git diff apps/frontend` está vazio (SC-003)

**Checkpoint**: a jornada principal está verificada e pode ser entregue como MVP

---

## Phase 4: User Story 2 - Comprovar que um formulário vazio é recusado (Priority: P2)

**Goal**: verificar que o envio vazio é recusado com uma mensagem por campo

**Independent Test**: executar somente este cenário e conferir que passa; remover a mensagem de um campo e conferir que falha

- [X] T010 [US2] Acrescentar a `apps/frontend-e2e/src/e2e/event-registration.cy.ts` o cenário de erro: verificar que `.error` não existe e que `button[type="submit"]` está desabilitado; enviar com `cy.get('form').submit()`, sem `force`; verificar que cada mensagem está visível com o texto exato: `#nome-error` "Informe o nome do evento, com 2 a 100 caracteres.", `#endereco-error` "Informe o endereço do evento, com 2 a 200 caracteres.", `#capacidade-error` "Informe uma capacidade inteira entre 1 e 1.000.000 de pessoas." e `#data-error` "Informe uma data válida no formato AAAA-MM-DD."; verificar que `form` continua visível e que `#success-title` não existe. Escrever os textos no teste, sem importá-los de `shared-types` (FR-005 a FR-007)
- [X] T011 [US2] Executar `npx nx e2e-cypress frontend-e2e --skip-nx-cache --output-style=static` e confirmar `2 passing`; em seguida, executar somente o cenário de erro, com `it.only` temporário em `apps/frontend-e2e/src/e2e/event-registration.cy.ts`, confirmar que passa sozinho e remover o `.only` (FR-008)
- [X] T012 [US2] Em `apps/frontend/src/app/event/event-page.html`, remover temporariamente, uma de cada vez, as mensagens `nome-error`, `endereco-error`, `capacidade-error` e `data-error`; confirmar que o cenário de erro falha nas quatro vezes, desfazer cada alteração e conferir que `git diff apps/frontend` está vazio (SC-003)

**Checkpoint**: os dois cenários funcionam juntos e isoladamente

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: documentar e comprovar que nada foi quebrado

- [X] T013 [P] Em `README.md`, incluir o Cypress em "Tecnologias", acrescentar à seção "Testes" `npx cypress install` e `npx nx e2e-cypress frontend-e2e`, e avisar que as duas ferramentas não devem ser executadas ao mesmo tempo; preservar o restante do arquivo, que ainda não está versionado (FR-011)
- [X] T014 [P] Executar `npx tsc --noEmit -p apps/frontend-e2e/tsconfig.json` e `npx nx run-many -t lint test build`; tudo deve passar, e o lint não pode ter avisos novos em relação a T002
- [X] T015 Com um único servidor aberto, executar os passos 4 e 1 de [quickstart.md](quickstart.md): 10 execuções consecutivas do Cypress sem falha (SC-001) e uma execução medida em até 1 minuto (SC-004); encerrar o servidor ao terminar (depende de T012)
- [X] T016 Executar `npx nx e2e frontend-e2e --skip-nx-cache` e comparar com T002: o mesmo total de testes do Playwright deve passar, sem listar arquivos `.cy.ts` (SC-005; depende de T015, por causa das portas) — Executado com `npx playwright test` e a API já no ar, pelo motivo do item 8 de research.md: 138 aprovados. Após a correção da espera pela API, `npx nx e2e frontend-e2e --skip-nx-cache` também aprovou os 138 em partida fria
- [X] T017 Revisar `git status` e `git diff`: a entrega contém somente `nx.json`, `package.json`, `package-lock.json`, `README.md`, `apps/frontend-e2e/` e `specs/003-create-event-tests/`; em `apps/frontend/`, somente `project.json` muda (espera pela API, incluída depois a pedido), e a mudança já existente em `.github/workflows/opencode-implementar.yml` não faz parte dela; remover `CFP_DATABASE_PATH` do ambiente

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup**: T001 → T002
- **Foundational**: depende do Setup. T003 → T005 → T006; T004 pode ocorrer a qualquer momento antes de T006
- **US1**: depende de T006. T007 → T008 → T009
- **US2**: depende de T006. T010 → T011 → T012
- **Polish**: T013 depende de T006; T014, de T012; T015 → T016 → T017, após T012 e com T013 e T014 concluídas antes de T017

### User Story Dependencies

- As histórias são verificáveis separadamente, mas usam o mesmo arquivo; por isso, US2 é escrita depois de US1. Se US2 for feita primeiro, T010 deve criar o arquivo com o `describe` e o `beforeEach` descritos em T007.

### Parallel Opportunities

- T004 com T003 ou T005
- T013 com T014
- Dentro de US1 e US2 não há paralelismo: as tarefas compartilham o arquivo de teste, a tela ou as portas

---

## Parallel Example: Foundational

```text
Task: "T003 Renomear os targets do Cypress em nx.json"
Task: "T004 Acrescentar os tipos do Cypress em apps/frontend-e2e/tsconfig.json"
```

## Parallel Example: User Stories

```text
US1: nenhuma tarefa em paralelo (T007 → T008 → T009)
US2: nenhuma tarefa em paralelo (T010 → T011 → T012)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Concluir Setup e Foundational
2. Concluir US1
3. **PARAR e VALIDAR**: o cenário de sucesso passa e detecta a regressão
4. Executar T014 e T016 antes de entregar

### Incremental Delivery

1. Setup e Foundational: as duas ferramentas coexistem
2. US1: jornada principal verificada (MVP)
3. US2: recusa do formulário vazio verificada
4. Polish: documentação, repetição e verificação completa

---

## Notes

- Usar `--skip-nx-cache` nas execuções que servem de prova; o Nx pode reapresentar um resultado guardado
- Não alterar a tela para fazer um teste passar; as mudanças de T009 e T012 são temporárias
- Fazer commits somente quando a pessoa mantenedora pedir
