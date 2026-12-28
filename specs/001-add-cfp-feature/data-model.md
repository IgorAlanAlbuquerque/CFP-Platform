# Data Model: Submissão de Palestras

## Proposta de palestra

Tipos em `shared-types`; formato HTTP em [contracts/submissions-api.md](contracts/submissions-api.md).

| Campo | Tipo | Regra (após remover espaços das pontas) | Coluna SQLite |
|-------|------|------------------------------------------|---------------|
| `id` | string | UUID gerado pela API; nunca aceito do cliente | `id TEXT PRIMARY KEY` |
| `name` | string | obrigatório, 2 a 100 caracteres | `name TEXT NOT NULL` |
| `email` | string | obrigatório, até 254 caracteres, formato `local@dominio.tld` | `email TEXT NOT NULL` |
| `talkTitle` | string | obrigatório, 5 a 150 caracteres | `talk_title TEXT NOT NULL` |
| `isGDE` | boolean | obrigatório na API; `false` inicial na página | `is_gde INTEGER NOT NULL CHECK (is_gde IN (0, 1))` |

- Tabela `submissions`, em modo `STRICT`.
- Caracteres são contados por ponto de código Unicode. Quebras de linha não são aceitas.
- `email` não é único: a mesma pessoa pode submeter várias palestras.
- Os valores são gravados já sem espaços nas pontas e sempre por parâmetros vinculados.

## Tipos compartilhados

| Tipo | Definição |
|------|-----------|
| `SpeakerDTO` | existente, sem alteração |
| `NewSpeakerDTO` | `Omit<SpeakerDTO, 'id'>` |
| `SubmissionReceiptDTO` | `Pick<SpeakerDTO, 'id'>` |
| `SubmissionErrorDTO` | `{ statusCode: number; message: string; errors: SubmissionFieldError[] }` |
| `SubmissionFieldError` | `{ field: string; messages: string[] }` |

As regras de validação acompanham os tipos como constantes, sem dependência de framework.

## Ciclo de vida

A proposta é criada uma vez e não muda: não há edição, cancelamento ou avaliação neste escopo.

## Estado do envio na página

| Estado | Transição |
|--------|-----------|
| `idle` | inicial; vai para `submitting` ao enviar um formulário válido |
| `submitting` | vai para `success` (201) ou `error` (400, 5xx, rede ou tempo esgotado) |
| `success` (com `id`) | vai para `idle`, com formulário limpo, em "Submeter outra palestra" |
| `error` (com mensagem) | vai para `submitting` em nova tentativa; os dados são mantidos |

O envio é permitido somente com formulário válido e estado diferente de `submitting`.
