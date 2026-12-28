# shared-types

Contratos e regras de validação compartilhados entre a API (`apps/api`) e a página (`apps/frontend`). É a única definição do que trafega entre as duas: nenhuma delas deve redeclarar esses tipos.

A biblioteca não depende de Angular, NestJS nem de APIs exclusivas do navegador ou do Node.

## Uso

Importe sempre pela entrada pública:

```ts
import { SUBMISSION_RULES, type NewSpeakerDTO } from 'shared-types';
```

## Contratos

| Exportação | Finalidade |
|------------|------------|
| `SpeakerDTO` | Proposta completa: `id`, `name`, `email`, `talkTitle` e `isGDE` |
| `NewSpeakerDTO` | Corpo enviado em `POST /api/submissions`: `SpeakerDTO` sem o `id`, que é atribuído pela API |
| `SubmissionReceiptDTO` | Resposta de uma proposta aceita: somente o `id`, sem dados pessoais |
| `SubmissionSummaryDTO` | Item da lista pública de `GET /api/submissions`: `id`, `name`, `talkTitle` e `isGDE`, sem o e-mail |
| `SubmissionErrorDTO` | Resposta de uma proposta recusada (400) |
| `SubmissionFieldError` | Mensagens de um campo dentro de `SubmissionErrorDTO` |

## Regras

| Exportação | Finalidade |
|------------|------------|
| `SUBMISSION_RULES` | `pattern` e `message` de `name`, `email` e `talkTitle` |
| `trimSubmissionText` | Remove os espaços das pontas; aplique antes de testar o `pattern` |
| `SubmissionTextRule`, `SubmissionTextField` | Tipos das regras e dos campos de texto |

A API e a página aplicam as mesmas regras. Ao mudar um contrato ou uma regra, atualize os dois lados na mesma alteração.

## Comandos

```powershell
npx nx lint shared-types
npx nx test shared-types
npx nx build shared-types
```
