# Research: Dashboard de Palestras Submetidas

**Date**: 2026-12-27 | **Plan**: [plan.md](plan.md)

Continuam válidas as decisões da [pesquisa da 001](../001-add-cfp-feature/research.md) sobre SQLite, testes e ambiente.

## 1. Contrato da lista

- **Decision**: `SubmissionSummaryDTO = Pick<SpeakerDTO, 'id' | 'name' | 'talkTitle' | 'isGDE'>`, em `shared-types`.
- **Rationale**: a decisão da FR-005 exclui o e-mail. Com `Pick`, um campo novo em `SpeakerDTO` só fica público se alguém o incluir.
- **Alternatives considered**: `SpeakerDTO[]`, como no pedido, exporia o e-mail. `Omit<SpeakerDTO, 'email'>` publicaria automaticamente campos futuros.

## 2. Rota

- **Decision**: `GET /api/submissions`, no `SubmissionsController`, devolvendo um array.
- **Rationale**: é o mesmo recurso do `POST` existente. O e-mail não entra no `SELECT`, então não depende de um filtro posterior.
- **Alternatives considered**: um `CfpController` separado dividiria o mesmo recurso. Um envelope com total e paginação não é necessário até 500 itens.

## 3. Ordem de registro (FR-004)

- **Decision**: `ORDER BY rowid DESC`, sem mudar o esquema.
- **Rationale**: a tabela tem chave `TEXT` e não é `WITHOUT ROWID`, portanto possui `rowid`, que cresce a cada inserção enquanto não há exclusões. Verificado neste ambiente com 500 linhas e chaves UUID: a ordem se manteve após fechar e reabrir o arquivo e após `VACUUM`.
- **Limite**: o SQLite não garante `rowid` estável após `VACUUM` nesse tipo de tabela. O projeto não executa `VACUUM` nem exclui propostas.
- **Alternatives considered**: uma coluna de data exigiria migração, e as propostas atuais ficariam sem valor real.

## 4. Consulta e estado no Angular

- **Decision**: `HttpClient` injetado no componente, lista em `WritableSignal<SubmissionSummaryDTO[]>` e outro Signal para a situação do carregamento. Limite de 15 s, como no envio.
- **Rationale**: segue o pedido. Há uma única chamada, sem conversão de dados, e um serviço só a repassaria. Separar a situação da lista impede confundir falha com lista vazia (SC-004).
- **Alternatives considered**: `httpResource` já é API pública na versão instalada e gerencia esses estados, mas substituiria o `HttpClient` e o `WritableSignal` pedidos.

## 5. Tabela ou cards

- **Decision**: `<ul role="list">` com um card por proposta: título em `h2` e os demais dados em `<dl>`.
- **Rationale**: o pedido aceita os dois. Títulos de até 150 caracteres não cabem bem em colunas a 320 px, e o card já existe no formulário. O `role` explícito mantém a lista anunciada no Safari, que pode ignorá-la quando os marcadores são removidos.
- **Alternatives considered**: tabela exigiria rolagem horizontal ou outro layout em telas estreitas.

## 6. Consistência visual (FR-009)

- **Decision**: mover as regras comuns para `apps/frontend/src/app/shared/page.css` e incluí-lo em `styleUrls` nas duas páginas.
- **Rationale**: os tokens são globais, mas botão e card estão isolados em `submission-page.css`. Um arquivo único evita cópias que divergem e mantém o encapsulamento.
- **Alternatives considered**: copiar as regras contraria a constituição. Levá-las ao `styles.css` global afetaria qualquer elemento futuro. Componentes de botão e card seriam abstração demais para duas páginas.

## 7. Falha de leitura nos testes

- **Decision**: no `api-e2e`, outra conexão ao mesmo arquivo executa `BEGIN EXCLUSIVE`; o GET deve responder 500 e, após `ROLLBACK`, voltar a 200.
- **Rationale**: a rota não recebe entrada, então não há caso de 400, e a constituição exige um caso de falha. Verificado neste ambiente: a leitura falha de imediato com `SQLITE_BUSY` (5) e volta a funcionar após o `ROLLBACK`, sem alterar dados.
- **Cuidados**: o teste fica no mesmo arquivo dos demais, para não bloquear outros em paralelo, e libera o banco em `finally`. O `api-e2e` roda em `apps/api-e2e`, então o caminho do banco deve ser resolvido a partir da raiz do workspace.
- **Alternatives considered**: remover a tabela destruiria dados. Testar só o 500 unitariamente não atende à constituição.

## 8. Links de navegação

- **Decision**: `<a routerLink>` com aparência de botão, em um `<nav>` depois do card.
- **Rationale**: leva a outro endereço, então a semântica correta é a de link, que também permite abrir em nova aba. Depois do card, não altera a ordem de foco já testada no formulário.
- **WebKit**: por padrão, a tecla Tab pula links sem `tabindex` explícito, o que foi observado no `frontend-e2e`. Os dois links usam `tabindex="0"` para serem alcançados em todos os navegadores testados.
- **Alternatives considered**: `<button>` com navegação por código perde esses recursos e, dentro do formulário, poderia enviá-lo.

## 9. Troca de página acessível

- **Decision**: `title` em cada rota e foco no `h1` (com `tabindex="-1"`) quando o `router-outlet` ativa uma página, exceto na primeira.
- **Rationale**: ao navegar, o link focado deixa de existir e o leitor de tela não anuncia a nova página. No primeiro carregamento o navegador já faz isso, e mover o foco mudaria o comportamento atual do formulário.
- **Alternatives considered**: uma região de anúncio informaria a troca, mas deixaria o foco perdido.
