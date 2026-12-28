# Implementation Plan: Submissão de Palestras (Call for Papers)

**Branch**: `001-add-cfp-feature` (ainda não criada) | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-add-cfp-feature/spec.md`; orientação do usuário: usar SQLite

## Summary

Uma página pública em Angular envia a proposta para `POST /api/submissions`. A API NestJS valida o corpo, grava em SQLite e devolve o identificador. Os dois lados usam tipos derivados de `SpeakerDTO` e as mesmas regras de validação, ambos em `shared-types`. As decisões estão em [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 6.0; Node 24.15 ou superior

**Primary Dependencies**: Angular 22.3 (Standalone Components, Signals, Signal Forms) e NestJS 12. Novas em runtime: `class-validator` e `class-transformer`. Nova em desenvolvimento: `@axe-core/playwright`

**Storage**: SQLite em arquivo, via `node:sqlite`; caminho em `CFP_DATABASE_PATH`, padrão `data/cfp.sqlite`

**Testing**: Jest (API, `shared-types`, `api-e2e`), Vitest (frontend), Playwright (`frontend-e2e`)

**Target Platform**: servidor Node e navegadores modernos

**Project Type**: aplicação web em monorepo Nx

**Performance Goals**: 95% dos envios válidos confirmados em até 2 s (SC-005)

**Constraints**: WCAG 2.2 AA; a partir de 320 px; bundle inicial de até 1 MB e estilo por componente de até 8 kB; sem dados pessoais em logs

**Scale/Scope**: uma página, um endpoint, uma tabela, uma instância da API

## Constitution Check

*GATE: avaliado antes da Phase 0 e novamente após a Phase 1.*

| Princípio | Antes | Depois | Como o desenho atende |
|-----------|-------|--------|------------------------|
| I. Contratos compartilhados | PASS | PASS | Requisição, resposta, erro e regras ficam só em `shared-types`, sem framework |
| II. Limites entre projetos | PASS | PASS | Comunicação apenas por `/api`; imports pelo `src/index.ts`; nenhuma lib nova |
| III. Segurança de tipos | PASS | PASS | Nenhuma opção é relaxada; a API valida em runtime |
| IV. Testes | PASS | PASS | Unitários, `api-e2e` com casos de falha e `frontend-e2e` da jornada principal |
| V. Experiência acessível | PASS | PASS | Estados e semântica definidos em [submission-page.md](contracts/submission-page.md); "carregando" não se aplica, pois a página não busca dados |
| Ferramentas de teste | PASS | PASS | Vitest no frontend e Jest na API, sem segunda ferramenta |
| Dependências de runtime | PASS | PASS | Duas, exigidas pelo usuário e pelo `ValidationPipe`; SQLite não acrescenta nenhuma |
| Dados pessoais | PASS | PASS | Resposta só com `id`; sem endpoint de leitura; banco fora do Git |
| Código gerado | PASS | PASS | Exemplos substituídos são removidos |

Nenhuma violação a justificar.

## Project Structure

### Documentation (this feature)

```text
specs/001-add-cfp-feature/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/requirements.md
├── contracts/
│   ├── submissions-api.md
│   └── submission-page.md
└── tasks.md             # criado por /speckit-tasks
```

### Source Code (repository root)

```text
shared-types/src/
├── index.ts                         # exporta os novos arquivos
└── lib/
    ├── speaker.dto.ts               # inalterado
    ├── submission.dto.ts            # tipos derivados
    ├── submission-rules.ts          # regras e remoção de espaços
    └── submission-rules.spec.ts

apps/api/src/app/
├── app.module.ts
└── submissions/
    ├── submissions.module.ts
    ├── submissions.controller.ts        # @Body() com ValidationPipe
    ├── submissions.controller.spec.ts   # 201 e 400 por HTTP
    ├── create-submission.dto.ts         # classe que implementa NewSpeakerDTO
    ├── submission-validation.pipe.ts    # opções e erros por campo
    ├── submissions.repository.ts        # único uso de node:sqlite
    └── submissions.repository.spec.ts   # gravação e reabertura do arquivo

apps/api-e2e/src/api/
└── submissions.spec.ts

apps/frontend/src/
├── index.html                       # lang="pt-BR" e título
├── styles.css                       # tokens visuais
└── app/
    ├── app.config.ts                # HttpClient
    ├── app.routes.ts                # rota "/"
    └── submission/
        ├── submission-page.ts|html|css
        ├── submission-page.spec.ts
        ├── submission.service.ts
        └── submission.service.spec.ts

apps/frontend-e2e/
├── playwright.config.mts            # webServer com API também em CI
└── src/submission.spec.ts
```

**Removidos por serem exemplos gerados**: `nx-welcome.ts`, `app.controller.*`, `app.service.*`, `shared-types.ts`, seus testes e os e2e de exemplo. `app.ts`, `app.html` e `app.spec.ts` são adaptados.

**Outros arquivos alterados**: `package.json`, `package-lock.json`, `apps/api/package.json` e `.gitignore` (`data/` e `tmp/`).

**Structure Decision**: manter os projetos existentes, com uma pasta por funcionalidade em cada aplicação.

## Design

- **API**: o controller chama o repositório diretamente; uma camada de serviço só repassaria a chamada. O repositório cria a pasta e a tabela ao iniciar, gera o UUID, grava e fecha a conexão ao encerrar o módulo.
- **Validação**: a classe da API implementa `NewSpeakerDTO`, para que divergências do contrato quebrem a compilação. O pipe fica ligado ao `@Body()`, de modo que os testes exercitem a mesma configuração da aplicação.
- **Frontend**: a página é standalone, guarda formulário e estado do envio em Signals e deriva o bloqueio com `computed`. O serviço faz o HTTP e converte falhas em mensagens.

## Test Strategy

| Projeto | Cobertura mínima |
|---------|------------------|
| `shared-types` (Jest) | limites exatos e um além, só espaços, acentos, emojis, e-mails válidos e inválidos |
| `api` (Jest) | **400** para cada linha da tabela de recusas em [submissions-api.md](contracts/submissions-api.md), sem nenhum registro; 201 com `id` e um registro; dados mantidos após fechar e reabrir o banco; falha de gravação gera 500 sem dados pessoais no log |
| `frontend` (Vitest) | **estado inicial dos Signals**; **botão bloqueado** no início, inválido e enviando, e liberado quando válido; erros após sair do campo; sucesso, falha com dados mantidos e reinício |
| `api-e2e` (Jest) | 201 e 400 na API em execução |
| `frontend-e2e` (Playwright) | jornada principal, correção de erro e falha de rede, só com teclado; axe em cada estado; 320 px |

SC-001 e SC-002 exigem teste com pessoas, e a revisão com leitor de tela é manual. Nenhum deles é comprovado pela suíte automatizada.

## Implementation Order

1. `shared-types`: tipos, regras e testes.
2. API: dependências, validação, repositório, endpoint e testes.
3. Frontend: tokens, página, serviço e testes.
4. e2e, remoção dos exemplos e validação do [quickstart.md](quickstart.md).

## Risks

- `node:sqlite` ainda é *release candidate*: uso isolado no repositório e versão mínima do Node declarada em `engines`.
- No Windows, `frontend:test` falha quando o diretório atual usa a letra do drive em minúscula (`d:\`): executar a partir de `D:\` ([research.md](research.md), item 10).
- Uma resposta perdida seguida de nova tentativa pode criar duas propostas: limite aceito ([research.md](research.md), item 9).
