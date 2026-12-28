# Quickstart: validar os testes E2E do Cadastro de Eventos

Executar na raiz do workspace, após a implementação, com as portas 3000 e 4200 livres. Comandos e garantias: [contracts/e2e-commands.md](contracts/e2e-commands.md).

## Preparação

```powershell
npm ci
npx cypress install
npx playwright install
$env:CFP_DATABASE_PATH = "tmp/e2e.sqlite"
```

## 1. As duas ferramentas coexistem

```powershell
npx nx show project frontend-e2e --json
```

`e2e` executa `playwright test` e `e2e-cypress` executa `cypress run`.

## 2. Os dois cenários passam

```powershell
npx nx e2e-cypress frontend-e2e --skip-nx-cache --output-style=static
```

Esperado: `2 passing`. A opção `--output-style=static` mostra cada cenário; sem ela, o Nx resume a saída.

## 3. Nada foi quebrado

```powershell
npx nx run-many -t lint test build
npx nx e2e frontend-e2e --skip-nx-cache
```

Todos devem passar. O lint pode exibir 2 avisos já existentes em testes do Playwright.

## 4. Repetição e duração (SC-001 e SC-004)

Com `npx nx serve frontend` aberto em outro terminal, iniciado com a mesma variável `CFP_DATABASE_PATH`:

```powershell
Push-Location apps/frontend-e2e
1..10 | ForEach-Object { npx cypress run; if ($LASTEXITCODE -ne 0) { throw "Falhou na execução $_" } }
Measure-Command { npx cypress run }
Pop-Location
```

Nenhuma execução deve falhar, e a medida deve ficar abaixo de 1 minuto.

## 5. Os testes detectam regressões (SC-003)

Com o mesmo servidor aberto, faça uma alteração por vez em `apps/frontend/src/app/event/event-page.html`, execute `npx cypress run` em `apps/frontend-e2e` e desfaça:

- remova, uma de cada vez, as quatro mensagens de erro: o cenário de erro falha;
- remova o título da confirmação: o cenário de sucesso falha.

Ao terminar, confirme com `git diff apps/frontend` que nada ficou alterado, encerre o servidor e execute `Remove-Item Env:CFP_DATABASE_PATH`.
