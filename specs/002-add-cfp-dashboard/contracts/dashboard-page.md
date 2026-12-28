# Contract: Página do Dashboard

Rota `/dashboard`, em `pt-BR`. Título do documento: "Palestras submetidas".

| Elemento | Nome ou texto | Comportamento |
|----------|---------------|---------------|
| Título `h1` | Palestras submetidas | único `h1` da página |
| Região `role="status"` | conforme o estado | sempre presente |
| Lista (`ul`) | Palestras submetidas | um item por proposta |
| Título do item (`h2`) | título da palestra | — |
| Dados do item (`dl`) | Palestrante; GDE | GDE como "Sim" ou "Não" |

## Estados

| Estado | Região de status | Conteúdo |
|--------|------------------|----------|
| Carregando | "Carregando palestras…" | sem lista |
| Com propostas | "1 palestra submetida" ou "N palestras submetidas" | lista |
| Vazio | "Ainda não há palestras submetidas." | sem lista |
| Erro | vazia | `role="alert"` com "Não foi possível carregar as palestras. Verifique sua conexão e tente novamente." e o botão "Tentar novamente" |

Ao tentar novamente, a mensagem de erro sai, a página volta a "Carregando" e o foco vai para o `h1`, pois o botão deixa de existir.

## Mudanças no formulário

- O formulário fica em `/talks/new`, e `/` redireciona para essa rota.
- A página não tem links próprios para o dashboard; a navegação é feita pelo menu global.
- Título do documento: "Submeter palestra", como hoje.
- A ordem de foco dos controles existentes não muda.

## Navegação

- O menu global fica no topo de todas as páginas, em `<header>`, antes do `<main>`, dentro de `<nav aria-label="Menu principal">`. É visível em todos os estados.
- O menu tem exatamente três links, nesta ordem:

  | Link | Rota |
  |------|------|
  | Cadastro de Evento | `/event/new` |
  | Cadastro de Palestra | `/talks/new` |
  | Dashboard | `/dashboard` |

- O link da página atual recebe `aria-current="page"`.
- Ao trocar de página, o foco vai para o `h1`. Na abertura direta, o foco não é movido.
- Voltar ao formulário o exibe no estado inicial.

## Visual

- Cards, botões, títulos e mensagens usam os mesmos estilos do formulário, a partir dos tokens de `apps/frontend/src/styles.css`. Nenhum token novo.
- Utilizável a partir de 320 px. Textos longos quebram linha e são exibidos por inteiro.
