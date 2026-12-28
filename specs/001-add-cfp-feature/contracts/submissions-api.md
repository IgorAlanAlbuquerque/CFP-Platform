# Contract: Submissions API

## `POST /api/submissions`

Público, sem autenticação. Corpo: `NewSpeakerDTO`, em `application/json`. Regras em [data-model.md](../data-model.md).

```json
{
  "name": "Ana Souza",
  "email": "ana@example.com",
  "talkTitle": "Signals na prática",
  "isGDE": false
}
```

### 201 Created

Enviado somente após o registro. Corpo: `SubmissionReceiptDTO`, sem dados pessoais.

```json
{ "id": "3f0e8a52-6c1b-4a55-9a1e-0d9f4a1c7b20" }
```

### 400 Bad Request

Nada é registrado. Corpo: `SubmissionErrorDTO`.

```json
{
  "statusCode": 400,
  "message": "Dados da submissão inválidos.",
  "errors": [
    { "field": "email", "messages": ["Informe um e-mail válido, com até 254 caracteres."] }
  ]
}
```

| Entrada | Campo indicado |
|---------|----------------|
| Campo ausente, `null`, vazio ou só com espaços | o próprio campo |
| Texto fora do tamanho ou do formato | o próprio campo |
| Tipo incorreto, incluindo `isGDE: "true"` ou `1` | o próprio campo |
| Propriedade não prevista, incluindo `id` | a propriedade |
| Corpo ausente ou `{}` | todos os campos |
| Corpo que não é objeto, incluindo `[]` | `errors` pode estar vazio |
| JSON malformado | recusado antes da validação; o corpo pode não trazer `errors` |

As mensagens não repetem os valores recebidos.

### 500 Internal Server Error

Falha ao registrar. A resposta é genérica, e o log não contém dados pessoais.

Não há endpoint de leitura.
