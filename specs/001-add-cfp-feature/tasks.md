---

description: "Lista de tarefas da submissão de palestras (Call for Papers)"
---

# Tasks: Submissão de Palestras (Call for Papers)

**Input**: Design documents from `/specs/001-add-cfp-feature/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: Obrigatórios: pedidos pelo usuário (FR-015) e exigidos pela constituição.

**Organization**: Tarefas agrupadas por história de usuário, em ordem de prioridade.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode ser executada em paralelo (arquivos diferentes, sem depender de tarefa incompleta)
- **[Story]**: história de usuário atendida (US1, US2, US3)
- Caminhos relativos à raiz do workspace

---

## Phase 1: Setup

**Purpose**: dependências e configuração

- [X] T001 Instalar `class-validator` (0.15) e `class-transformer` (0.5) como dependências e `@axe-core/playwright` como dependência de desenvolvimento em `package.json` e `package-lock.json`; repetir as duas primeiras nas dependências de `apps/api/package.json`; declarar `"engines": { "node": ">=24.15.0" }` em `package.json`
- [X] T002 [P] Ignorar `data/` e `tmp/` em `.gitignore`, pois os bancos SQLite contêm dados pessoais
- [X] T003 [P] Usar `npx nx run frontend:serve` como `webServer` também em CI em `apps/frontend-e2e/playwright.config.mts`, pois `serve-static` não sobe a API nem encaminha `/api`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: contrato e regras compartilhados, e remoção dos exemplos gerados

**⚠️ CRITICAL**: nenhuma história começa antes do fim desta fase

- [X] T004 [P] Criar em `shared-types/src/lib/submission.dto.ts` os tipos `NewSpeakerDTO` (`Omit<SpeakerDTO, 'id'>`), `SubmissionReceiptDTO` (`Pick<SpeakerDTO, 'id'>`), `SubmissionFieldError` (`{ field: string; messages: string[] }`) e `SubmissionErrorDTO` (`{ statusCode: number; message: string; errors: SubmissionFieldError[] }`), sem alterar `speaker.dto.ts`
- [X] T005 [P] Escrever testes Jest em `shared-types/src/lib/submission-rules.spec.ts`: nome com 1, 2, 100 e 101 caracteres; título com 4, 5, 150 e 151; e-mail com 254 e 255, sem `@`, sem domínio e com `a@b..c`; só espaços, acentos, apóstrofos, quebra de linha e emojis contados como um ponto de código
- [X] T006 Criar em `shared-types/src/lib/submission-rules.ts` a função que remove espaços das pontas e, para cada campo, `pattern` e `message` em pt-BR: nome `/^.{2,100}$/u` ("obrigatório, 2 a 100 caracteres"), título `/^.{5,150}$/u` ("obrigatório, 5 a 150 caracteres") e e-mail `/^(?=.{1,254}$)[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/u` ("obrigatório, até 254 caracteres, formato `local@dominio.tld`"); fazer T005 passar
- [X] T007 Exportar os arquivos de T004 e T006 em `shared-types/src/index.ts` e remover `shared-types/src/lib/shared-types.ts` e `shared-types/src/lib/shared-types.spec.ts`
- [X] T008 [P] Remover `apps/api/src/app/app.controller.ts`, `app.controller.spec.ts`, `app.service.ts`, `app.service.spec.ts` e `apps/api-e2e/src/api/api.spec.ts`, retirando as referências de `apps/api/src/app/app.module.ts`
- [X] T009 [P] Definir em `apps/frontend/src/styles.css` os tokens de cor, espaçamento e tipografia como propriedades CSS, com contraste WCAG 2.2 AA e foco visível global; usar `lang="pt-BR"` e o título "Submeter palestra" em `apps/frontend/src/index.html`
- [X] T010 [P] Adicionar `provideHttpClient()` em `apps/frontend/src/app/app.config.ts`
- [X] T011 [P] Remover `apps/frontend/src/app/nx-welcome.ts` e `apps/frontend-e2e/src/example.spec.ts`; deixar `apps/frontend/src/app/app.ts` e `app.html` só com o `<main>` e o `router-outlet`; adaptar `apps/frontend/src/app/app.spec.ts` para verificar o `<main>`

**Checkpoint**: `lint`, `test` e `build` passam, executados em comandos separados ([research.md](research.md), item 10)

---

## Phase 3: User Story 1 - Submeter uma palestra (Priority: P1) 🎯 MVP

**Goal**: preencher o formulário, enviar e receber a confirmação com identificador, com a proposta gravada em SQLite

**Independent Test**: enviar dados válidos, ver a confirmação e encontrar a proposta no banco com o mesmo `id`, inclusive após reiniciar a API

### Tests for User Story 1

> Escrever primeiro e confirmar que falham antes da implementação

- [X] T012 [P] [US1] Testar em `apps/api/src/app/submissions/submissions.repository.spec.ts`, com arquivo temporário: gravação dos campos com UUID, dados e `id` mantidos após fechar e reabrir, `isGDE` nos dois valores, duas propostas com o mesmo e-mail e texto com aspas e SQL gravado literalmente
- [X] T013 [P] [US1] Testar em `apps/api/src/app/submissions/submissions.controller.spec.ts`, com a aplicação Nest em porta livre, prefixo `/api`, banco temporário e `axios`: 201 com corpo contendo apenas `id` e exatamente um registro sem espaços nas pontas; 400 sem registro para campo ausente, e-mail inválido, `isGDE: "true"` e `id` enviado pelo cliente
- [X] T014 [P] [US1] Testar em `apps/frontend/src/app/submission/submission.service.spec.ts`, com `HttpTestingController`, o `POST /api/submissions` com valores sem espaços nas pontas e o retorno do `id`
- [X] T015 [P] [US1] Testar com Vitest em `apps/frontend/src/app/submission/submission-page.spec.ts`: **estado inicial dos Signals** (textos vazios, `isGDE` `false`, envio `idle`) sem erros visíveis; **botão bloqueado** no início, com cada campo inválido e durante o envio, e liberado quando válido; envio duplo gera uma única requisição; confirmação com `id`; "Submeter outra palestra" restaura o estado inicial
- [X] T016 [P] [US1] Testar em `apps/api-e2e/src/api/submissions.spec.ts` o 201 com dados válidos e o 400 com e-mail inválido na API em execução
- [X] T017 [P] [US1] Testar em `apps/frontend-e2e/src/submission.spec.ts` a jornada: abrir `/`, preencher, enviar, ver o identificador e iniciar outra submissão

### Implementation for User Story 1

- [X] T018 [P] [US1] Criar `apps/api/src/app/submissions/create-submission.dto.ts`: classe que implementa `NewSpeakerDTO`, com `@Transform` que remove espaços somente de strings, `@Matches` com os padrões e mensagens de `shared-types` em `name`, `email` e `talkTitle`, e `@IsBoolean` em `isGDE` ("obrigatório na API")
- [X] T019 [P] [US1] Criar `apps/api/src/app/submissions/submission-validation.pipe.ts`: `ValidationPipe` com `whitelist`, `forbidNonWhitelisted`, `forbidUnknownValues` e `transform` ativos, sem conversão implícita de tipos
- [X] T020 [P] [US1] Criar `apps/api/src/app/submissions/submissions.repository.ts` com `node:sqlite`: arquivo em `CFP_DATABASE_PATH` ou `data/cfp.sqlite`, pasta criada se faltar, tabela `submissions` em modo `STRICT` (`id TEXT PRIMARY KEY`, `name TEXT NOT NULL`, `email TEXT NOT NULL`, `talk_title TEXT NOT NULL`, `is_gde INTEGER NOT NULL CHECK (is_gde IN (0, 1))`), `INSERT` com parâmetros vinculados, `id` de `randomUUID()` e conexão fechada ao destruir o módulo
- [X] T021 [US1] Criar `apps/api/src/app/submissions/submissions.controller.ts`, com `POST submissions` recebendo `@Body()` com o pipe de T019 e devolvendo só `{ id }` após a gravação, e `submissions.module.ts`; importar o módulo em `apps/api/src/app/app.module.ts` e chamar `enableShutdownHooks()` em `apps/api/src/main.ts` (depende de T018, T019 e T020)
- [X] T022 [P] [US1] Criar `apps/frontend/src/app/submission/submission.service.ts`, que remove os espaços das pontas com a função de `shared-types` e envia o `POST`
- [X] T023 [US1] Criar o componente standalone `apps/frontend/src/app/submission/submission-page.ts`, `submission-page.html` e `submission-page.css` com Signal Forms, `validate()` usando as regras de `shared-types`, estado do envio em `signal` e bloqueio em `computed`; seguir os nomes acessíveis, `autocomplete`, texto de ajuda e estados de envio e sucesso de [contracts/submission-page.md](contracts/submission-page.md); usar somente os tokens de T009 e funcionar a partir de 320 px; em qualquer falha, manter os dados, liberar o envio e exibir uma mensagem genérica (depende de T022)
- [X] T024 [US1] Associar a rota `''` à página em `apps/frontend/src/app/app.routes.ts` (depende de T023)

**Checkpoint**: T012 a T017 passam; o MVP pode ser demonstrado

---

## Phase 4: User Story 2 - Corrigir erros e recuperar-se de falhas (Priority: P2)

**Goal**: explicar cada erro junto ao campo e permitir nova tentativa sem perda de dados

**Independent Test**: provocar erro em cada campo, enviar dados inválidos direto à API e simular indisponibilidade, verificando mensagens, recusa e dados mantidos

### Tests for User Story 2

- [X] T025 [P] [US2] Ampliar `apps/api/src/app/submissions/submissions.controller.spec.ts` com **400** e nenhum registro para todas as linhas da tabela de recusas de [contracts/submissions-api.md](contracts/submissions-api.md), incluindo `null`, só espaços, `isGDE: 1`, corpo ausente, `{}`, `[]` e JSON malformado; verificar `errors` por campo sem os valores recebidos; verificar 500 genérico em falha de gravação, sem nome, e-mail ou título no log
- [X] T026 [P] [US2] Ampliar `apps/frontend/src/app/submission/submission.service.spec.ts`: 400 com e sem `errors`, 500, falha de rede e tempo esgotado em 15 s
- [X] T027 [P] [US2] Ampliar `apps/frontend/src/app/submission/submission-page.spec.ts`: erro só após sair do campo, desaparecimento ao corrigir, erros da API junto aos campos, dados mantidos, nova tentativa após falha e texto com marcação exibido como texto comum
- [X] T028 [P] [US2] Ampliar `apps/api-e2e/src/api/submissions.spec.ts` com o formato de `SubmissionErrorDTO` e a recusa de propriedade não prevista
- [X] T029 [P] [US2] Ampliar `apps/frontend-e2e/src/submission.spec.ts` com correção de um campo e com falha de rede seguida de nova tentativa bem-sucedida

### Implementation for User Story 2

- [X] T030 [P] [US2] Adicionar a `apps/api/src/app/submissions/submission-validation.pipe.ts` um `exceptionFactory` que produza `SubmissionErrorDTO` com `message` "Dados da submissão inválidos." e mensagens em pt-BR por campo, inclusive para propriedade não prevista, sem repetir valores
- [X] T031 [P] [US2] Garantir em `apps/api/src/app/submissions/submissions.repository.ts` que a falha de gravação seja relançada como erro sem dados da proposta, resultando em 500 genérico
- [X] T032 [P] [US2] Converter em `apps/frontend/src/app/submission/submission.service.ts` as falhas em um resultado tipado (recusa com erros por campo ou indisponibilidade), com limite de 15 s
- [X] T033 [US2] Exibir em `apps/frontend/src/app/submission/submission-page.ts`, `submission-page.html` e `submission-page.css` as mensagens por campo com `aria-invalid` e `aria-describedby`, e a falha de envio em `role="alert"`; remover o erro da API quando o campo for alterado (depende de T032)

**Checkpoint**: US1 e US2 funcionam de ponta a ponta

---

## Phase 5: User Story 3 - Submeter usando tecnologia assistiva (Priority: P3)

**Goal**: concluir a submissão com teclado ou leitor de tela, com anúncio de erros, andamento e resultado

**Independent Test**: concluir uma submissão com correção de erro só com teclado e depois com leitor de tela

### Tests for User Story 3

- [X] T034 [P] [US3] Ampliar `apps/frontend/src/app/submission/submission-page.spec.ts`: `role="status"` presente antes do envio, `aria-busy` durante o envio e foco no título da confirmação, no alerta de falha e no campo Nome ao recomeçar
- [X] T035 [P] [US3] Criar `apps/frontend-e2e/src/submission-accessibility.spec.ts`: jornada com correção de erro só com teclado, axe com regras WCAG A e AA até 2.2 nos estados inicial, com erro, enviando, sucesso e falha, e ausência de rolagem horizontal em 320 px

### Implementation for User Story 3

- [X] T036 [US3] Implementar em `apps/frontend/src/app/submission/submission-page.ts` e `submission-page.html` a região de status permanente, `aria-busy` e a movimentação de foco definidas em [contracts/submission-page.md](contracts/submission-page.md)
- [X] T037 [US3] Corrigir em `apps/frontend/src/app/submission/submission-page.html`, `submission-page.css` e `apps/frontend/src/styles.css` os problemas apontados por T035
- [ ] T038 [US3] Concluir manualmente a jornada com leitor de tela (NVDA ou equivalente) e registrar ferramenta, navegador e resultado em `specs/001-add-cfp-feature/quickstart.md`; exige uma pessoa

**Checkpoint**: as três histórias estão completas

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T039 [P] Atualizar `shared-types/README.md` com a finalidade da biblioteca e os contratos exportados
- [X] T040 Executar `npx nx run-many -t lint`, `-t test` e `-t build` em comandos separados e confirmar os orçamentos de `apps/frontend/project.json`
- [X] T041 Executar `api-e2e` e `frontend-e2e`, um de cada vez, com `CFP_DATABASE_PATH` próprio, conforme `specs/001-add-cfp-feature/quickstart.md`; Firefox e WebKit exigem `npx playwright install`
- [X] T042 Executar a validação manual de `specs/001-add-cfp-feature/quickstart.md`, incluindo reinício da API, e medir 100 envios válidos, com 95% confirmados em até 2 s (SC-005)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup**: sem dependências
- **Foundational**: depende do Setup e bloqueia todas as histórias
- **US1**: depende da Foundational
- **US2**: depende da US1, pois amplia o mesmo endpoint e a mesma página
- **US3**: depende da US2, pois verifica os estados de erro e falha
- **Polish**: depende das histórias desejadas

### Dentro das fases

- T006 depende de T005; T007, de T004 e T006
- Em cada história, os testes vêm antes da implementação
- US1: T018, T019 e T020 → T021; T022 → T023 → T024
- US2: T032 → T033
- US3: T036 → T037 → T038

### Parallel Opportunities

- Setup: T002 e T003
- Foundational: T004, T005, T008, T009, T010 e T011
- Em cada história, todos os testes marcados com [P]
- US1: a API (T018 a T021) e o frontend (T022 a T024) podem avançar ao mesmo tempo
- US2: T030, T031 e T032

## Parallel Example: User Story 1

```text
Testes, em paralelo:         T012, T013, T014, T015, T016, T017
Implementação, em paralelo:  T018, T019, T020, T022
Frente da API:               T021
Frente do frontend:          T023 → T024
```

## Parallel Example: User Story 2

```text
Testes, em paralelo:         T025, T026, T027, T028, T029
Implementação, em paralelo:  T030, T031, T032
Em seguida:                  T033
```

## Parallel Example: User Story 3

```text
Testes, em paralelo:         T034, T035
Em seguida:                  T036 → T037 → T038
```

---

## Implementation Strategy

### MVP First

1. Concluir Setup e Foundational.
2. Concluir a US1.
3. Parar e validar a submissão de ponta a ponta.

O MVP já valida os dados na API e usa rótulos e semântica acessíveis. Antes de ir para `main`, precisa também das verificações de acessibilidade da US3, exigidas pela constituição.

### Incremental Delivery

1. US1: submissão gravada e confirmada.
2. US2: erros claros e recuperação de falhas.
3. US3: acessibilidade verificada de ponta a ponta.

## Notes

- SC-001 e SC-002 dependem de teste com pessoas e não são comprovados por estas tarefas.
- Encerrar os servidores de desenvolvimento antes dos e2e, para não reutilizar uma API ligada ao banco de desenvolvimento.

---

## Phase 7: Convergence

- [X] T043 CRITICAL: criar `apps/frontend-e2e/src/submission.spec.ts` com a jornada principal: abrir `/`, preencher, enviar, ver o identificador e iniciar outra submissão; conclui T017, per Constitution IV, US1/AC2 e US1/AC4 (missing)
- [X] T044 Ampliar `apps/frontend-e2e/src/submission.spec.ts` com a correção de um campo e com falha de rede seguida de nova tentativa bem-sucedida, com os dados mantidos; conclui T029 e depende de T043, per US2/AC2 e US2/AC4 (missing)
- [X] T045 Criar `apps/frontend-e2e/src/submission-accessibility.spec.ts` com a jornada só com teclado, axe com regras WCAG A e AA até 2.2 nos estados inicial, com erro, enviando, sucesso e falha, e ausência de rolagem horizontal em 320 px; corrigir na página os problemas encontrados; conclui T035 e T037, per FR-013 e SC-006 (missing)
- [X] T046 Executar `api-e2e` e `frontend-e2e`, um de cada vez, com `CFP_DATABASE_PATH` próprio e sem servidores de desenvolvimento abertos, e corrigir as falhas; conclui T041 e depende de T043 a T045, per plan: Test Strategy (partial)
- [ ] T047 Concluir a jornada com leitor de tela (NVDA ou equivalente) e registrar ferramenta, navegador e resultado em `specs/001-add-cfp-feature/quickstart.md`; exige uma pessoa; conclui T038 e depende de T045, per US3/AC2, US3/AC3, US3/AC4 e SC-006 (missing)
- [X] T048 Executar a validação manual de `specs/001-add-cfp-feature/quickstart.md`, incluindo reinício da API, e medir 100 envios válidos, com 95% confirmados em até 2 s; conclui T042, per SC-005 (missing)
- [X] T049 Substituir o texto gerado de `shared-types/README.md` pela finalidade da biblioteca e pelos contratos exportados; conclui T039, per plan: shared-types (partial)
