---

description: "Lista de tarefas do dashboard de palestras submetidas"
---

# Tasks: Dashboard de Palestras Submetidas

**Input**: Design documents from `/specs/002-add-cfp-dashboard/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: Obrigatórios: exigidos pela FR-014 e pela constituição.

**Organization**: Tarefas agrupadas por história de usuário, em ordem de prioridade.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode ser executada em paralelo (arquivos diferentes, sem depender de tarefa incompleta)
- **[Story]**: história de usuário atendida (US1, US2, US3)
- Caminhos relativos à raiz do workspace

---

## Phase 1: Setup

**Purpose**: confirmar o ponto de partida; não há dependências a instalar

- [X] T001 Executar `npx nx run-many -t lint test build` antes de qualquer mudança e confirmar que tudo passa, com o diretório atual em `D:\` maiúsculo no Windows ([pesquisa da 001](../001-add-cfp-feature/research.md), item 10)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: contrato e estilos usados pelas histórias

**⚠️ CRITICAL**: nenhuma história começa antes do fim desta fase

- [X] T002 [P] Adicionar a `shared-types/src/lib/submission.dto.ts` o tipo `SubmissionSummaryDTO`, definido como `Pick<SpeakerDTO, 'id' | 'name' | 'talkTitle' | 'isGDE'>`, com comentário de que é a visão pública e não inclui o e-mail; não alterar `speaker.dto.ts`; incluir o tipo na lista de contratos de `shared-types/README.md`
- [X] T003 [P] Mover de `apps/frontend/src/app/submission/submission-page.css` para o novo `apps/frontend/src/app/shared/page.css` as regras comuns às duas páginas (`.page`, `h1`, `h2`, `p`, `.status`, `.card`, `.alert` com sua cor e quebra de texto, `.help` e `button` com `:hover` e `:disabled`), sem mudar valores; estender as regras de `button` a `.button`, com `display: inline-block`, `text-align: center` e `text-decoration: none` para links; em `apps/frontend/src/app/submission/submission-page.ts`, trocar `styleUrl` por `styleUrls` com `page.css` antes do arquivo da página

**Checkpoint**: `lint`, `test` e `build` passam sem mudança nos testes, e o formulário mantém a aparência

---

## Phase 3: User Story 1 - Consultar as palestras submetidas (Priority: P1) 🎯 MVP

**Goal**: abrir `/dashboard` e ver todas as propostas, sem e-mail, da mais recente para a mais antiga

**Independent Test**: registrar propostas conhecidas pela API, abrir `/dashboard` e comparar a lista, a ordem e o total com o que foi registrado

### Tests for User Story 1

> Escrever primeiro e confirmar que falham antes da implementação

- [X] T004 [P] [US1] Ampliar `apps/api/src/app/submissions/submissions.repository.spec.ts` com testes de `findAll()`: `[]` sem propostas; três propostas da mais recente para a mais antiga, também após fechar e reabrir o banco; `isGDE` como `true` e `false`; propostas com dados iguais em itens distintos; cada item com exatamente `id`, `name`, `talkTitle` e `isGDE`
- [X] T005 [P] [US1] Ampliar `apps/api/src/app/submissions/submissions.controller.spec.ts` com um `describe` de `GET /api/submissions`, reutilizando a preparação existente: 200 com `[]`; 200 com os itens esperados e nenhum e-mail no corpo; registros inalterados após a consulta; 500 genérico quando a leitura falha (por exemplo, sem a tabela no banco temporário), sem dados pessoais na resposta nem no log
- [X] T006 [P] [US1] Ampliar `apps/api-e2e/src/api/submissions.spec.ts`, no mesmo arquivo para não rodar em paralelo com os demais: 200 com duas propostas recém-criadas na ordem correta e sem e-mail; 500 enquanto outra conexão `node:sqlite` mantém `BEGIN EXCLUSIVE` no arquivo de `CFP_DATABASE_PATH` (padrão `data/cfp.sqlite`), resolvido a partir da raiz do workspace, com `ROLLBACK` e fechamento em `finally`, e 200 em seguida ([research.md](research.md), item 7)
- [X] T007 [P] [US1] Criar `apps/frontend/src/app/cfp-dashboard/cfp-dashboard.component.spec.ts`, com `HttpTestingController`: **estado inicial dos Signals** (lista `[]`, situação `loading`) e um único `GET /api/submissions`; itens na ordem recebida, com título, "Palestrante" e "GDE" como "Sim" ou "Não"; "1 palestra submetida" e "N palestras submetidas"; "Ainda não há palestras submetidas." só após resposta vazia, nunca ao carregar ou falhar; marcação HTML em nome e título exibida como texto
- [X] T008 [P] [US1] Criar `apps/frontend-e2e/src/dashboard.spec.ts`: criar duas propostas com títulos únicos pela API, abrir `/dashboard` diretamente e verificar a posição relativa e os dados de cada uma; verificar a lista vazia com a resposta de `**/api/submissions` simulada. O banco é compartilhado com outros testes: não verificar o total absoluto

### Implementation for User Story 1

- [X] T009 [US1] Criar `findAll(): SubmissionSummaryDTO[]` em `apps/api/src/app/submissions/submissions.repository.ts`: `SELECT id, name, talk_title, is_gde FROM submissions ORDER BY rowid DESC`, sem ler `email`, convertendo `talk_title` em `talkTitle` e `is_gde` (0 ou 1) em booleano; em falha, lançar erro só com o código do SQLite, compartilhando com `create()` o tratamento existente (depende de T002)
- [X] T010 [US1] Adicionar `@Get()` a `apps/api/src/app/submissions/submissions.controller.ts`, devolvendo `SubmissionSummaryDTO[]` de `findAll()`; fazer T004 e T005 passarem (depende de T009)
- [X] T011 [P] [US1] Criar o componente standalone `CfpDashboardComponent` (seletor `app-cfp-dashboard`) em `apps/frontend/src/app/cfp-dashboard/cfp-dashboard.component.ts`, `.html` e `.css`: `HttpClient` injetado, `submissions: WritableSignal<SubmissionSummaryDTO[]>` iniciado com `[]` e Signal de situação `'loading' | 'loaded' | 'error'`; `GET /api/submissions` ao criar, cancelado com `takeUntilDestroyed`; `h1` "Palestras submetidas", região `role="status"` permanente com o total ou a mensagem de lista vazia, e `<ul role="list">` rotulada, com um card por proposta, `h2` e `<dl>`, conforme [contracts/dashboard-page.md](contracts/dashboard-page.md); `styleUrls` com `../shared/page.css` e só tokens existentes no CSS próprio; textos longos quebram linha a partir de 320 px (depende de T002 e T003)
- [X] T012 [US1] Adicionar `{ path: 'dashboard', component: CfpDashboardComponent }` em `apps/frontend/src/app/app.routes.ts`; fazer T007 passar (depende de T011)

**Checkpoint**: T004 a T008 passam; o MVP pode ser demonstrado em `/dashboard`

---

## Phase 4: User Story 2 - Navegar entre o formulário e o dashboard (Priority: P2)

**Goal**: ir de uma página à outra com uma única ação, sem enviar proposta e sem perder o foco

**Independent Test**: a partir de `/`, usar o link para o dashboard, com o formulário vazio e após uma confirmação, e voltar

### Tests for User Story 2

- [X] T013 [P] [US2] Ampliar `apps/frontend/src/app/submission/submission-page.spec.ts`: incluir `provideRouter([])` na preparação, sem mudar os testes existentes, e verificar o link "Ver palestras submetidas" para `/dashboard`, fora do `<form>`, no formulário inválido e na confirmação
- [X] T014 [P] [US2] Ampliar `apps/frontend/src/app/cfp-dashboard/cfp-dashboard.component.spec.ts`: incluir `provideRouter([])` e verificar o link "Submeter palestra" para `/` ao carregar, com itens, sem itens e em erro
- [X] T015 [P] [US2] Ampliar `apps/frontend/src/app/app.spec.ts` com `appRoutes` e HTTP de teste: `/dashboard` exibe o dashboard; títulos do documento "Submeter palestra" e "Palestras submetidas"; foco no `h1` ao trocar de página, nos dois sentidos, e foco não movido no primeiro carregamento
- [X] T016 [P] [US2] Ampliar `apps/frontend-e2e/src/dashboard.spec.ts`: com o formulário parcialmente preenchido, ir ao dashboard sem nenhum `POST` e voltar ao formulário vazio; submeter uma proposta, usar o link da confirmação e vê-la na lista

### Implementation for User Story 2

- [X] T017 [P] [US2] Adicionar a `apps/frontend/src/app/submission/submission-page.html`, depois do bloco do formulário e da confirmação, `<nav aria-label="Páginas">` com `<a class="button" routerLink="/dashboard">Ver palestras submetidas</a>`; dar `tabindex="-1"` ao `h1`; importar `RouterLink` em `submission-page.ts`; colocar o espaçamento do `nav` em `apps/frontend/src/app/shared/page.css`
- [X] T018 [P] [US2] Adicionar a `apps/frontend/src/app/cfp-dashboard/cfp-dashboard.component.html`, depois do conteúdo e em todos os estados, `<nav aria-label="Páginas">` com `<a class="button" routerLink="/">Submeter palestra</a>`; dar `tabindex="-1"` ao `h1`; importar `RouterLink` em `cfp-dashboard.component.ts`
- [X] T019 [US2] Definir `title` nas duas rotas em `apps/frontend/src/app/app.routes.ts` e, em `apps/frontend/src/app/app.ts` e `app.html`, usar o evento `(activate)` do `router-outlet` para levar o foco ao `h1` da nova página após a renderização, exceto na primeira ativação ([research.md](research.md), item 9) (depende de T017 e T018)

**Checkpoint**: US1 e US2 funcionam, e os testes da 001 continuam passando

---

## Phase 5: User Story 3 - Compreender a espera e recuperar-se de falhas (Priority: P3)

**Goal**: distinguir carregamento, falha e lista vazia, e permitir nova tentativa

**Independent Test**: simular lentidão e indisponibilidade, ver as mensagens e recuperar a lista sem recarregar a página

### Tests for User Story 3

- [X] T020 [P] [US3] Ampliar `apps/frontend/src/app/cfp-dashboard/cfp-dashboard.component.spec.ts`: "Carregando palestras…" na região de status; `role="alert"` com a mensagem do contrato e o botão "Tentar novamente" após 500, falha de rede e 15 s sem resposta, com a região de status vazia; nova tentativa volta a `loading`, remove o alerta, leva o foco ao `h1`, faz uma só requisição e exibe a lista; segunda falha volta a exibir o alerta
- [X] T021 [P] [US3] Ampliar `apps/frontend-e2e/src/dashboard.spec.ts`: falha de rede, mensagem de erro sem a de lista vazia e recuperação com "Tentar novamente"
- [X] T022 [P] [US3] Criar `apps/frontend-e2e/src/dashboard-accessibility.spec.ts`, com respostas simuladas: axe com regras WCAG A e AA até 2.2 e ausência de rolagem horizontal em 320 px nos estados carregando, vazio, erro e com itens, incluindo nome de 100 e título de 150 caracteres sem espaços; jornada só com teclado do formulário ao dashboard, nova tentativa após falha e retorno, com foco visível

### Implementation for User Story 3

- [X] T023 [US3] Implementar em `apps/frontend/src/app/cfp-dashboard/cfp-dashboard.component.ts` e `.html` o texto de carregamento, o limite de 15 s com `timeout`, o alerta de erro, o botão "Tentar novamente" e o foco no `h1` ao tentar de novo, conforme a tabela de estados de [contracts/dashboard-page.md](contracts/dashboard-page.md)
- [X] T024 [US3] Corrigir os problemas apontados por T022 em `apps/frontend/src/app/cfp-dashboard/cfp-dashboard.component.html`, `cfp-dashboard.component.css` e `apps/frontend/src/app/shared/page.css` (depende de T023)

**Checkpoint**: as três histórias estão completas

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T025 Executar `npx nx run-many -t lint test build` e confirmar os orçamentos de `apps/frontend/project.json`, sem alterá-los
- [X] T026 Executar `api-e2e` e `frontend-e2e`, um de cada vez, com `CFP_DATABASE_PATH` próprio e sem servidores de desenvolvimento abertos, conforme `specs/002-add-cfp-dashboard/quickstart.md`
- [X] T027 Executar os passos 1 a 7 da validação manual de `specs/002-add-cfp-dashboard/quickstart.md`, incluindo 20 aberturas com 500 propostas, com pelo menos 19 em até 2 s (SC-002), e a comparação visual das duas páginas (SC-006)
- [ ] T028 Concluir com leitor de tela (NVDA ou equivalente) o passo 8 de `specs/002-add-cfp-dashboard/quickstart.md` e registrar nele ferramenta, navegador e resultado; exige uma pessoa

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup**: sem dependências
- **Foundational**: depende do Setup e bloqueia todas as histórias
- **US1**: depende da Foundational
- **US2**: depende da US1, pois precisa da página de destino
- **US3**: depende da US1, pois amplia a mesma página; a jornada de teclado de T022 depende também da US2
- **Polish**: depende das histórias desejadas

### Dentro das fases

- Em cada história, os testes vêm antes da implementação
- US1: T009 → T010; T011 → T012
- US2: T017 e T018 → T019
- US3: T023 → T024

### Parallel Opportunities

- Foundational: T002 e T003
- Em cada história, todos os testes marcados com [P]
- US1: a API (T009 e T010) e o frontend (T011 e T012) podem avançar ao mesmo tempo
- US2: T017 e T018

## Parallel Example: User Story 1

```text
Testes, em paralelo:   T004, T005, T006, T007, T008
Frente da API:         T009 → T010
Frente do frontend:    T011 → T012
```

## Parallel Example: User Story 2

```text
Testes, em paralelo:         T013, T014, T015, T016
Implementação, em paralelo:  T017, T018
Em seguida:                  T019
```

## Parallel Example: User Story 3

```text
Testes, em paralelo:   T020, T021, T022
Em seguida:            T023 → T024
```

---

## Implementation Strategy

### MVP First

1. Concluir Setup e Foundational.
2. Concluir a US1.
3. Parar e validar a lista em `/dashboard`.

O MVP serve para demonstração. Antes de ir para `main`, precisa também da US3, pois a constituição exige os estados de carregamento e erro e as verificações de acessibilidade.

### Incremental Delivery

1. US1: propostas consultáveis pelo endereço.
2. US2: páginas ligadas entre si.
3. US3: espera e falhas claras, com acessibilidade verificada.

## Notes

- O aviso de que nome e palestra ficarão públicos não faz parte destas tarefas; o risco está registrado no [plan.md](plan.md).
- Os testes da 001 não podem ser removidos nem afrouxados.

---

## Phase 7: Convergence

- [ ] T029 Concluir com leitor de tela (NVDA ou equivalente) o passo 8 de `specs/002-add-cfp-dashboard/quickstart.md`, conferindo os anúncios de carregamento, total, lista vazia, erro e troca de página, e registrar nele ferramenta, navegador e resultado; exige uma pessoa; conclui T028, per SC-005 e FR-011 (missing)
