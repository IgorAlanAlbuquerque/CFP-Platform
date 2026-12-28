# Feature Specification: Testes E2E do Cadastro de Eventos

**Feature Branch**: `003-create-event-tests`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User description:

> create-event-tests
> Objetivo: Criar testes E2E tradicionais com Cypress para a tela de Cadastro de Eventos (/even/new).
> Localização: Crie o arquivo de teste no projeto E2E gerado (ex: 'apps/frontend-e2e/src/e2e/event-registratition.cy.ts');
>
> Diretrizes Obrigatórias: 1. Cenário de Sucesso: Navegar até a rota '/event/new', preencher os campos (Nome, Endereço, Capacidade, Data) usando seletores CSS convencionais ('class', 'id' ou 'name'), clicar no botão de submeter e verificar se a submissão ocorreu com sucesso.
> 2. Cenário de Erro: Navegar até '/event/new', submeter o formulário vazio e usar asserções para verificar se as mensagens de erro nativa de validação aparecem na tela.
> 3. Regra de Ouro: Use EXCLUSIVAMENTE a sintaxe tradicional Cypress ('cy.get()', 'cy.contains()', 'should()'). Não adicione biblioteca extremas de IA neste momento.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Comprovar que um evento válido é cadastrado (Priority: P1)

Uma pessoa da equipe executa a verificação automatizada e confirma que quem preenche corretamente a tela de Cadastro de Evento consegue concluir o cadastro.

**Why this priority**: É a jornada principal da tela. Se ela falhar, nenhum evento é cadastrado.

**Independent Test**: Executar somente este cenário com a aplicação em funcionamento e conferir que ele passa; impedir o cadastro ou a confirmação e conferir que ele falha.

**Acceptance Scenarios**:

1. **Given** a tela de Cadastro de Evento aberta em seu endereço próprio, **When** Nome, Endereço, Capacidade e Data são preenchidos com valores válidos, **Then** o botão de cadastro fica disponível.
2. **Given** os quatro campos válidos, **When** o botão de cadastro é clicado, **Then** a tela exibe a confirmação "Evento cadastrado" com o nome informado, e o formulário deixa de ser exibido.

---

### User Story 2 - Comprovar que um formulário vazio é recusado (Priority: P2)

Uma pessoa da equipe executa a verificação automatizada e confirma que o envio do formulário vazio é recusado, com uma explicação para cada campo.

**Why this priority**: Protege a qualidade dos dados e a orientação a quem preenche, mas depende de a jornada principal existir.

**Independent Test**: Executar somente este cenário e conferir que ele passa; remover a mensagem de um dos campos e conferir que ele falha.

**Acceptance Scenarios**:

1. **Given** a tela recém-aberta, **When** nada foi preenchido, **Then** nenhuma mensagem de erro é exibida e o botão de cadastro está indisponível.
2. **Given** o formulário vazio, **When** seu envio é acionado, **Then** cada campo exibe sua própria mensagem:
   - Nome: "Informe o nome do evento, com 2 a 100 caracteres."
   - Endereço: "Informe o endereço do evento, com 2 a 200 caracteres."
   - Capacidade: "Informe uma capacidade inteira entre 1 e 1.000.000 de pessoas."
   - Data: "Informe uma data válida no formato AAAA-MM-DD."
3. **Given** o envio vazio recusado, **When** as mensagens são exibidas, **Then** o formulário permanece na tela e a confirmação de cadastro não aparece.

### Edge Cases

- Botão indisponível com o formulário vazio: um clique não envia nada. O cenário de erro aciona o envio do próprio formulário, sem alterar a tela para liberar o botão.
- Execuções repetidas: eventos cadastrados antes não alteram o resultado.
- Execução isolada ou em outra ordem: cada cenário abre a tela novamente e não depende do outro.
- Serviço de cadastro fora do ar: o cenário de sucesso falha; ele não passa com uma resposta simulada.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A verificação MUST abrir a tela de Cadastro de Evento diretamente pelo seu endereço em cada cenário.
- **FR-002**: O cenário de sucesso MUST preencher Nome, Endereço, Capacidade e Data com valores válidos e clicar no botão de cadastro.
- **FR-003**: O cenário de sucesso MUST comprovar o resultado pela confirmação visível, incluindo o nome do evento informado.
- **FR-004**: O cenário de sucesso MUST usar o serviço de cadastro real, sem respostas simuladas.
- **FR-005**: O cenário de erro MUST acionar o envio do formulário sem preencher nenhum campo.
- **FR-006**: O cenário de erro MUST comprovar que a mensagem de cada um dos quatro campos está visível, com o texto esperado e junto ao campo correspondente.
- **FR-007**: O cenário de erro MUST comprovar que nenhuma confirmação de cadastro é exibida.
- **FR-008**: Os cenários MUST ser independentes entre si e repetíveis, sem preparação ou limpeza manual de dados.
- **FR-009**: A verificação MUST seguir as restrições de ferramenta, sintaxe e localização do pedido, sem bibliotecas adicionais de automação ou de IA.
- **FR-010**: A entrega MUST NOT alterar o comportamento da tela nem remover, ignorar ou enfraquecer verificações existentes.
- **FR-011**: A verificação MUST poder ser executada por um comando documentado do projeto, sem impedir a execução das verificações existentes.

### Key Entities

- **Evento**: a entidade já cadastrada pela tela, sem novos atributos. Reúne nome, endereço, capacidade e data.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Os 2 cenários passam em 10 execuções consecutivas, sem intervenção manual.
- **SC-002**: 100% dos campos obrigatórios (4 de 4) são preenchidos no cenário de sucesso e têm sua mensagem comprovada no cenário de erro.
- **SC-003**: A verificação falha quando a confirmação de cadastro ou qualquer uma das quatro mensagens é removida.
- **SC-004**: Com a aplicação já em funcionamento, os 2 cenários terminam em até 1 minuto.
- **SC-005**: 100% das verificações que passavam antes da entrega continuam passando.

## Assumptions

- As restrições técnicas do campo **Input** devem ser tratadas no plano.
- O endereço correto é `/event/new`; `/even/new` é erro de digitação.
- "Mensagens de erro nativa de validação" são as mensagens que a própria tela exibe junto aos campos. Os avisos do navegador estão desativados nessa tela e não aparecem.
- As novas verificações coexistem com as atuais, que não são migradas nem substituídas.
- A tela de Cadastro de Evento e o serviço de cadastro já existem e são pré-requisitos.
- Ficam fora do escopo: outras telas, falhas de rede, acessibilidade, valores inválidos além do formulário vazio e a inclusão na integração contínua.
