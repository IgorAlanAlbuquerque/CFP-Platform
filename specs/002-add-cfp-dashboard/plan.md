# Implementation Plan: Dashboard de Palestras Submetidas

**Branch**: `002-add-cfp-dashboard` (ainda não criada) | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/002-add-cfp-dashboard/spec.md`

## Summary

`GET /api/submissions` devolve as propostas registradas, sem e-mail, da mais recente para a mais antiga. Uma página Angular em `/dashboard` as exibe em uma lista de cards com os mesmos estilos do formulário, e links ligam as duas páginas. As decisões estão em [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 6.0; Node 24.15 ou superior

**Primary Dependencies**: Angular 22.3 (Standalone Components, Signals, Router, `HttpClient`) e NestJS 12. Nenhuma dependência nova

**Storage**: tabela SQLite `submissions` existente, somente leitura nesta funcionalidade e sem mudança de esquema

**Testing**: Jest (API e `api-e2e`), Vitest (frontend), Playwright com axe (`frontend-e2e`)

**Target Platform**: servidor Node e navegadores modernos

**Project Type**: aplicação web em monorepo Nx

**Performance Goals**: lista de até 500 propostas exibida em até 2 s em 95% das aberturas (SC-002)

**Constraints**: WCAG 2.2 AA; a partir de 320 px; bundle inicial de até 1 MB e estilo por componente de até 8 kB; e-mail nunca sai do banco nesta consulta; sem dados pessoais em logs

**Scale/Scope**: uma página, um endpoint, até 500 propostas, sem paginação

## Constitution Check

*GATE: avaliado antes da Phase 0 e novamente após a Phase 1.*

| Princípio | Antes | Depois | Como o desenho atende |
|-----------|-------|--------|------------------------|
| I. Contratos compartilhados | PASS | PASS | `SubmissionSummaryDTO` é definido só em `shared-types`, derivado de `SpeakerDTO` |
| II. Limites entre projetos | PASS | PASS | Comunicação apenas por `/api`; nenhuma lib nova |
| III. Segurança de tipos | PASS | PASS | Nenhuma opção é relaxada; a rota não recebe entrada externa |
| IV. Testes | PASS | PASS | Unitários, `api-e2e` com um caso de falha e `frontend-e2e` da jornada |
| V. Experiência acessível | PASS | PASS | Quatro estados, foco e semântica definidos em [dashboard-page.md](contracts/dashboard-page.md); estilos compartilhados a partir dos tokens |
| Ferramentas de teste | PASS | PASS | As já adotadas |
| Dependências de runtime | PASS | PASS | Nenhuma nova |
| Desempenho | PASS | PASS | Orçamentos do build inalterados |
| Dados pessoais | PASS | PASS | Só o nome é devolvido, exigido pela FR-003; o e-mail não é lido do banco |

Nenhuma violação a justificar.

## Project Structure

### Documentation (this feature)

```text
specs/002-add-cfp-dashboard/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/requirements.md
├── contracts/
│   ├── submissions-list-api.md
│   └── dashboard-page.md
└── tasks.md             # criado por /speckit-tasks
```

### Source Code (repository root)

```text
shared-types/src/lib/
└── submission.dto.ts                    # + SubmissionSummaryDTO

apps/api/src/app/submissions/
├── submissions.controller.ts            # + @Get()
├── submissions.controller.spec.ts       # + casos do GET
├── submissions.repository.ts            # + findAll()
└── submissions.repository.spec.ts       # + ordem e ausência de e-mail

apps/api-e2e/src/api/
└── submissions.spec.ts                  # + 200 e 500 do GET

apps/frontend/src/app/
├── app.ts|html                          # foco no h1 ao navegar
├── app.spec.ts
├── app.routes.ts                        # + 'dashboard' e títulos das rotas
├── shared/
│   └── page.css                         # novo: estilos comuns às duas páginas
├── submission/
│   ├── submission-page.ts|html|css      # + link; estilos comuns saem daqui
│   └── submission-page.spec.ts
└── cfp-dashboard/                       # novo
    ├── cfp-dashboard.component.ts|html|css
    └── cfp-dashboard.component.spec.ts

apps/frontend-e2e/src/
├── dashboard.spec.ts                    # novo
└── dashboard-accessibility.spec.ts      # novo
```

**Structure Decision**: manter os projetos existentes e a organização de uma pasta por funcionalidade.

**Nomes do pedido**: a rota entra no `SubmissionsController`, que é o `cfpController` do pedido, e `CfpFormComponent` corresponde a `SubmissionPage`. Nenhum dos dois é renomeado. O componente novo usa o nome pedido, `CfpDashboardComponent`.

## Design

- **API**: `findAll()` seleciona apenas `id`, `name`, `talk_title` e `is_gde`, por `rowid` decrescente, e converte cada linha para `SubmissionSummaryDTO`. Falhas de leitura seguem o tratamento do `create()`: o erro lançado leva só o código do SQLite.
- **Dashboard**: `CfpDashboardComponent` injeta o `HttpClient` e guarda a lista em `WritableSignal<SubmissionSummaryDTO[]>`. Um segundo Signal indica `loading`, `error` ou `loaded`; lista vazia é `loaded` com zero itens. A consulta tem limite de 15 s, é cancelada ao sair da página e pode ser repetida após um erro.
- **Estilos**: as regras comuns (`.page`, títulos, `.status`, `.card`, `.alert`, `.help` e botão) saem de `submission-page.css` para `shared/page.css`, incluído em `styleUrls` nos dois componentes. O botão passa a valer também para links com a classe `button`.
- **Navegação**: links do Router com aparência de botão, fora do `<form>` e depois do card, para não enviar a proposta nem mudar a ordem de foco dos campos. No formulário, o mesmo link atende também à confirmação.
- **Troca de página**: cada rota define o título do documento. O `App` leva o foco ao `h1` nas trocas de página, mas não no primeiro carregamento.

## Test Strategy

| Projeto | Cobertura mínima |
|---------|------------------|
| `api` (Jest) | 200 com `[]`; todas as propostas, da mais recente para a mais antiga, inclusive após reabrir o banco; `isGDE` booleano; chaves exatas do contrato e **nenhum e-mail na resposta**; consulta não altera registros; falha de leitura gera 500 sem dados pessoais na resposta nem no log |
| `frontend` (Vitest) | **estado inicial dos Signals** (`[]` e carregando); lista, total no singular e no plural, GDE em texto; vazio; erro por falha e por tempo esgotado; nova tentativa; marcação exibida como texto; links nas duas páginas; rota `/dashboard`; foco no `h1` só ao navegar |
| `api-e2e` (Jest) | 200 com a proposta recém-criada e sem e-mail; 500 com o banco bloqueado por outra conexão ([research.md](research.md), item 7) |
| `frontend-e2e` (Playwright) | submeter e ver a proposta no dashboard; ordem; ida e volta; falha e nova tentativa; abertura direta; jornada só com teclado; axe e 320 px em cada estado, com textos no tamanho máximo |

Os testes existentes continuam valendo sem afrouxamento. Os de `SubmissionPage` só ganham o provedor do Router, exigido pelo novo link.

A revisão com leitor de tela, a medição da SC-002 e a comparação visual da SC-006 são manuais, pelo [quickstart.md](quickstart.md).

## Implementation Order

1. `shared-types`: `SubmissionSummaryDTO`.
2. API: repositório, rota e testes.
3. Frontend: extração dos estilos comuns, com os testes atuais passando antes de seguir.
4. Frontend: dashboard e rota; depois links, títulos e foco.
5. e2e e validação do [quickstart.md](quickstart.md).

## Risks

- **Publicação de nomes**: o formulário não avisa que nome e palestra ficarão públicos, e já pode haver propostas enviadas sem esse aviso. A spec não trata disso; convém decidir antes de publicar.
- **Sem paginação**: a resposta cresce com o número de propostas. Acima de 500, a decisão deve ser revista.
- **Ordem por `rowid`**: vale enquanto não houver exclusão de propostas ([research.md](research.md), item 3).
- **Abertura direta de `/dashboard`**: funciona no servidor de desenvolvimento. Uma hospedagem futura precisará devolver `index.html` para essa rota.
- **Sair durante um envio**: a proposta pode ter sido registrada sem que a confirmação seja vista.
