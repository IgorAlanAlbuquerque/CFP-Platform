# CFP Platform

Plataforma de Call for Papers (CFP): pessoas palestrantes submetem propostas de palestra e consultam as que já foram enviadas.

> **Projeto de estudo.** Desenvolvido no módulo de UI/UX da UniPDS para experimentar a orquestração de múltiplos agentes de IA no desenvolvimento de software. Não se destina a uso em produção.

## Como foi desenvolvido

O sistema foi implementado por agentes de IA trabalhando simultaneamente, cada um em sua própria branch e em seu próprio [worktree do Git](https://git-scm.com/docs/git-worktree). Assim, um agente não altera os arquivos em que o outro está trabalhando.

| Agente | Onde executa | Branch | Responsabilidade |
|--------|--------------|--------|------------------|
| Backend | Local, worktree `cfp-backend` | `001-add-cfp-feature-backend` | API de submissão de palestras |
| Frontend | Local, worktree `cfp-frontend` | `001-add-cfp-feature-frontend` | Página de submissão de palestras |
| Independente ([OpenCode](https://opencode.ai)) | GitHub Actions | `opencode/issue-*`, criada pelo workflow | Cadastro de local do evento (em andamento) |

### Agentes em paralelo

1. **Especificação:** cada funcionalidade começou com o [Spec Kit](https://github.com/github/spec-kit), que gerou especificação, plano, contratos e tarefas em [`specs/`](specs/). Os princípios do projeto estão na [constituição](.specify/memory/constitution.md).
2. **Contrato comum:** os tipos e as regras de validação foram definidos primeiro em [`shared-types`](shared-types/README.md), para que os dois lados pudessem avançar sem depender um do outro.
3. **Implementação simultânea:** os agentes de backend e frontend trabalharam em paralelo, cada um no seu worktree.
4. **Integração:** as branches foram reunidas em `chore/integrate-cfp-feature` e chegaram à `main` por pull request.

### Agente independente

O agente do OpenCode não compartilha máquina nem contexto com os demais. Um comentário iniciado por `/oc` em uma issue aciona o [workflow](.github/workflows/opencode-implementar.yml), que executa o agente no GitHub Actions. O resultado é entregue em um pull request, revisado por uma pessoa antes do merge.

## Tecnologias

- **Monorepo:** Nx e TypeScript
- **Frontend:** Angular 22, com Signals
- **Backend:** NestJS 12 e SQLite
- **Testes:** Vitest, Jest e Playwright, com verificações de acessibilidade por axe; Cypress na tela de Cadastro de Evento

## Estrutura

```text
apps/
  api/            API NestJS
  api-e2e/        Testes de ponta a ponta da API
  frontend/       Aplicação Angular
  frontend-e2e/   Testes de ponta a ponta no navegador
shared-types/     Contratos e regras compartilhados
specs/            Especificações, planos e tarefas
```

## Como executar

Requer Node.js 24.15 ou superior.

```powershell
npm ci
npx nx serve frontend
```

O comando também inicia a API. Acesse:

- Formulário de submissão: <http://localhost:4200>
- Palestras submetidas: <http://localhost:4200/dashboard>
- API: <http://localhost:3000/api/submissions>

As propostas ficam em `data/cfp.sqlite`, fora do controle de versão. Para usar outro arquivo, defina a variável `CFP_DATABASE_PATH`.

## Testes

```powershell
npx nx run-many -t lint test build
```

Para os testes de ponta a ponta, encerre os servidores de desenvolvimento e use um banco separado:

```powershell
npx playwright install
npx cypress install
$env:CFP_DATABASE_PATH = "tmp/e2e.sqlite"
npx nx e2e api-e2e
npx nx e2e frontend-e2e
npx nx e2e-cypress frontend-e2e
Remove-Item Env:CFP_DATABASE_PATH
```

Em `frontend-e2e`, `e2e` executa o Playwright (`src/*.spec.ts`) e `e2e-cypress`, o Cypress (`src/e2e/*.cy.ts`). Execute um de cada vez, porque os dois usam as portas 3000 e 4200. Para abrir a interface do Cypress, use `npx nx open-cypress frontend-e2e`.

No Windows, se `frontend:test` falhar com `Vitest failed to find the runner`, abra o terminal com a letra do drive em maiúscula (`D:\`, não `d:\`).
