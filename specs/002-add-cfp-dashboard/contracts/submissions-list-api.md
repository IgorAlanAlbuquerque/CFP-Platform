# Contract: Submissions API (listagem)

Complementa o [contrato da 001](../../001-add-cfp-feature/contracts/submissions-api.md), cuja observação "Não há endpoint de leitura" deixa de valer. O `POST` não muda.

## `GET /api/submissions`

Público, sem autenticação, parâmetros ou corpo. Não altera propostas.

### 200 OK

Corpo: `SubmissionSummaryDTO[]`, com todas as propostas, da mais recente para a mais antiga.

```json
[
  {
    "id": "3f0e8a52-6c1b-4a55-9a1e-0d9f4a1c7b20",
    "name": "Ana Souza",
    "talkTitle": "Signals na prática",
    "isGDE": false
  }
]
```

- Sem propostas, o corpo é `[]`.
- Cada item tem exatamente esses quatro campos. O e-mail nunca é devolvido.

### 500 Internal Server Error

Falha ao consultar. A resposta é genérica, e nem ela nem o log contêm dados pessoais.
