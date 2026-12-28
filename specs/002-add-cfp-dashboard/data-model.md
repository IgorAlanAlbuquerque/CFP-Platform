# Data Model: Dashboard de Palestras Submetidas

## Proposta de palestra

Entidade e tabela da [001](../001-add-cfp-feature/data-model.md), sem mudança de esquema. O dashboard só lê.

| Campo exibido | Tipo | Coluna SQLite | Uso no dashboard |
|---------------|------|---------------|------------------|
| `id` | string | `id` | identifica o item na lista; não é exibido |
| `talkTitle` | string | `talk_title` | título do card |
| `name` | string | `name` | "Palestrante" |
| `isGDE` | boolean | `is_gde` (0 ou 1) | "GDE": "Sim" ou "Não" |

- `email` não é selecionado, devolvido nem recebido pela página.
- Ordem: `rowid` decrescente, da mais recente para a mais antiga.
- Propostas com dados iguais são itens distintos, pois o `id` difere.

## Tipo compartilhado

| Tipo | Definição |
|------|-----------|
| `SubmissionSummaryDTO` | `Pick<SpeakerDTO, 'id' \| 'name' \| 'talkTitle' \| 'isGDE'>` |

`SpeakerDTO` e os demais tipos não mudam.

## Estado do dashboard

Dois Signals: a lista (`SubmissionSummaryDTO[]`, inicialmente `[]`) e a situação.

| Situação | Exibição | Transição |
|----------|----------|-----------|
| `loading` | andamento | inicial; vai para `loaded` (200) ou `error` (qualquer falha ou 15 s) |
| `loaded` com itens | total e lista | final até nova abertura |
| `loaded` sem itens | mensagem de lista vazia | final até nova abertura |
| `error` | mensagem e nova tentativa | vai para `loading` em "Tentar novamente" |
