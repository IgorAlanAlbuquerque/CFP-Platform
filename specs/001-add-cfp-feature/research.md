# Research: Submissão de Palestras (Call for Papers)

**Date**: 2026-12-27 | **Plan**: [plan.md](plan.md)

## 1. Acesso ao SQLite

- **Decision**: usar `node:sqlite` (`DatabaseSync`), módulo nativo do Node, isolado em um repositório da API.
- **Rationale**: SQLite foi pedido pelo usuário. O módulo nativo não acrescenta dependência de runtime, como prefere a constituição. Foi verificado neste ambiente (Node 24.15.0, SQLite 3.51.3): funciona no Jest 30 com `--experimental-vm-modules` e no bundle do webpack. Os tipos já vêm em `@types/node`.
- **Risco**: a documentação do Node 24 classifica o módulo como *release candidate* (1.2), ainda não estável. O repositório é o único arquivo que o importa, o que limita o custo de uma troca. Versão mínima adotada: Node 24.15.
- **Alternatives considered**:
  - `better-sqlite3`: maduro, mas é dependência nativa com binário por plataforma. É a alternativa caso o módulo nativo se mostre inadequado.
  - TypeORM com `@nestjs/typeorm`: três dependências para uma única tabela e um único `INSERT`.

## 2. Durabilidade e local do banco

- **Decision**: arquivo definido por `CFP_DATABASE_PATH`, com padrão `data/cfp.sqlite` na raiz do workspace. `data/` entra no `.gitignore`. Mantêm-se os padrões do SQLite para journal e `synchronous` (FULL). O esquema é criado na inicialização com `CREATE TABLE IF NOT EXISTS`.
- **Rationale**: a resposta 201 só ocorre após o `INSERT` confirmado (FR-010). `dist/` não serve, pois o build a limpa. O arquivo contém dados pessoais e não pode ser versionado.
- **Alternatives considered**: WAL com `synchronous=NORMAL` pode perder as últimas transações em queda de energia. Uma ferramenta de migração é prematura com uma única versão de esquema.

## 3. Validação na API

- **Decision**: `class-validator` e `class-transformer` com `ValidationPipe` aplicado ao `@Body()`. Opções: `whitelist`, `forbidNonWhitelisted`, `forbidUnknownValues` e `transform` ativos, sem conversão implícita de tipos. Um `exceptionFactory` produz os erros por campo.
- **Rationale**: exigência do usuário. O `ValidationPipe` depende dos dois pacotes. `forbidUnknownValues` precisa ser explícito porque o Nest o desativa por padrão, o que deixaria passar corpos sem metadados, como `[]`. Sem conversão implícita, `"true"` não vira `true`.
- **Dependências de runtime novas**: `class-validator` 0.15 e `class-transformer` 0.5, compatíveis com o Nest 12 instalado. Entram em `package.json` e em `apps/api/package.json`.
- **Alternatives considered**: Zod e validação manual contrariam a exigência.

## 4. Mesmas regras nos dois lados (FR-007)

- **Decision**: `shared-types` exporta expressões regulares e a função de remoção de espaços. A API as aplica com `@Transform` e `@Matches`; o frontend, com `validate()`.
- **Rationale**: os validadores prontos divergem: Angular e `class-validator` têm regras próprias de e-mail e contam emojis de forma diferente. Com a flag `u`, a contagem é por caractere Unicode nos dois lados.
- **Alternatives considered**: `@Length`/`@IsEmail` com `minLength`/`email` duplicariam regras e poderiam discordar.

## 5. Contratos compartilhados

- **Decision**: manter `SpeakerDTO` intacto e derivar dele `NewSpeakerDTO` (sem `id`) e `SubmissionReceiptDTO` (só `id`).
- **Rationale**: preserva o contrato exigido, impede que o cliente defina o `id` (FR-009) e evita devolver dados pessoais (FR-014).
- **Alternatives considered**: tornar `id` opcional enfraqueceria o contrato.

## 6. Formulário e estado no Angular

- **Decision**: Signal Forms (`@angular/forms/signals`) para o formulário e um `signal` de união discriminada para o estado do envio.
- **Rationale**: atende à exigência de Signals. Os tipos da versão 22.3.4 instalada marcam `form`, `submit`, `validate` e `FormField` como API pública desde a 22.0.
- **Alternatives considered**: Reactive Forms exigiria sincronizar Observables com Signals; controlar manualmente toque, erro e validade repetiria o que a API já oferece.

## 7. Acessibilidade do envio bloqueado

- **Decision**: botão com `disabled` nativo e texto de ajuda permanente associado por `aria-describedby`. Após o envio, o foco vai para o título da confirmação ou para o alerta de erro.
- **Rationale**: o bloqueio é exigido. Como botão desabilitado não recebe foco, a explicação precisa existir como texto na página. Mover o foco evita que ele se perca quando o botão é desabilitado.
- **Alternatives considered**: `aria-disabled` manteria o foco, mas exigiria bloquear o envio por código e enfraqueceria o teste de bloqueio pedido.

## 8. Testes

- **Decision**: Jest na API e em `shared-types`, Vitest no frontend, Jest em `api-e2e` e Playwright em `frontend-e2e` com `@axe-core/playwright` (dependência de desenvolvimento).
- **Rationale**: segue a constituição e a decisão registrada no checklist. Os testes de 400 sobem a aplicação Nest em porta livre e usam `axios`, já instalado, sem precisar de `supertest`.
- **Limite**: o axe detecta só parte dos problemas. A revisão por teclado e leitor de tela continua manual.

## 9. Falhas de rede

- **Decision**: limite de 15 s por envio; ao expirar, vale o mesmo tratamento de falha de conexão.
- **Limite aceito**: se a resposta se perder depois do registro, uma nova tentativa cria outra proposta. Cada confirmação ainda corresponde a exatamente uma proposta (SC-004). Uma chave de idempotência resolveria, mas não está na spec.

## 10. Falha de `frontend:test` conforme a letra do drive (Windows)

- **Observado**: `frontend:test` falha com `Vitest failed to find the runner` quando o diretório atual usa a letra do drive em minúscula (`d:\`) e passa com ela em maiúscula (`D:\`). Em 2026-12-27, sem cache e sem outros alvos em paralelo, falhou nas 2 execuções em `d:\` e passou nas 2 em `D:\`.
- **Correção**: a versão anterior deste item associava a falha à execução paralela de `lint`, `test` e `build`. Ela também ocorre com `test` executado sozinho.
- **Causa provável**: o mesmo módulo do Vitest carregado por dois caminhos que diferem só na letra do drive. O mecanismo interno não foi verificado.
- **Decision**: executar os testes a partir de um caminho com a letra do drive em maiúscula. Nenhum teste deixa de rodar.

## 11. Ambiente dos testes e2e

- **Decision**: usar `frontend:serve` como `webServer` do Playwright também em CI. O `serve-static` configurado hoje não encaminha `/api` nem sobe a API.
- **Banco**: os e2e usam `CFP_DATABASE_PATH` próprio, para não gravar no banco de desenvolvimento.
- **Navegadores**: nesta máquina só o Chromium está instalado; Firefox e WebKit exigem `npx playwright install`.
