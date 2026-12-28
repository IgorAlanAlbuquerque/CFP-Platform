# Data Model: Testes E2E do Cadastro de Eventos

**Date**: 2026-12-28 | **Plan**: [plan.md](plan.md)

Nenhuma entidade é criada ou alterada. Os testes usam o evento já definido em `shared-types`.

## Campos, seletores e mensagens

| Campo | Seletor | Valor no cenário de sucesso | Seletor do erro | Mensagem no envio vazio |
|-------|---------|-----------------------------|-----------------|-------------------------|
| Nome | `#nome` | Centro de Convenções | `#nome-error` | Informe o nome do evento, com 2 a 100 caracteres. |
| Endereço | `#endereco` | Rua das Flores, 100 | `#endereco-error` | Informe o endereço do evento, com 2 a 200 caracteres. |
| Capacidade | `#capacidade` | 500 | `#capacidade-error` | Informe uma capacidade inteira entre 1 e 1.000.000 de pessoas. |
| Data | `#data` | 2030-05-20 | `#data-error` | Informe uma data válida no formato AAAA-MM-DD. |

As mensagens ficam escritas no teste, e não importadas de `shared-types`, para que uma mudança involuntária no texto seja detectada.

## Outros elementos

| Elemento | Seletor |
|----------|---------|
| Formulário | `form` |
| Botão de cadastro | `button[type="submit"]` |
| Título da confirmação | `#success-title` |
| Nome na confirmação | `strong` |
| Qualquer mensagem de campo | `.error` |

## Estados da tela verificados

| Estado inicial | Ação | Estado final |
|----------------|------|--------------|
| Vazio: sem erros, botão desabilitado | Preencher os quatro campos | Válido: botão habilitado |
| Válido | Clicar no botão | Cadastrado: confirmação visível, formulário ausente |
| Vazio | Enviar o formulário | Recusado: quatro mensagens, formulário visível, confirmação ausente |
