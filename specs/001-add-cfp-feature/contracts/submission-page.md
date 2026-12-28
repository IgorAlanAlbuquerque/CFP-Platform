# Contract: Página de Submissão

Rota `/talks/new`, em `pt-BR`. A rota `/` redireciona para ela.

| Elemento | Nome acessível | Comportamento |
|----------|----------------|---------------|
| Título `h1` | Submeter palestra | único `h1` da página |
| Campo de texto | Nome | obrigatório, `autocomplete="name"` |
| Campo de e-mail | E-mail | obrigatório, `autocomplete="email"` |
| Campo de texto | Título da palestra | obrigatório |
| Caixa de seleção | Sou Google Developer Expert (GDE) | desmarcada no início |
| Botão | Enviar proposta | `disabled` enquanto inválido ou enviando |

## Erros e estados

- O erro aparece depois que a pessoa sai do campo. O campo recebe `aria-invalid="true"` e `aria-describedby` com o `id` da mensagem.
- Um texto permanente, ligado ao botão por `aria-describedby`, informa que o envio é liberado quando os campos obrigatórios estão corretos.
- **Enviando**: `aria-busy="true"` no formulário e "Enviando proposta…" em uma região `role="status"` que já existe antes do envio.
- **Sucesso**: a confirmação substitui o formulário, com o identificador e o botão "Submeter outra palestra". O foco vai para o título da confirmação.
- **Falha**: a mensagem aparece em `role="alert"` e recebe o foco. Os dados permanecem e o envio é liberado.
- **Recusa (400)**: igual à falha, com as mensagens da API junto aos campos correspondentes.
- Ao submeter outra palestra, o formulário volta ao estado inicial e o foco vai para o campo Nome.

## Visual

Utilizável a partir de 320 px, com foco visível e contraste WCAG 2.2 AA. Cores, espaçamentos e tipografia vêm de propriedades CSS em `apps/frontend/src/styles.css`.
