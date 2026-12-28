# Feature Specification: Dashboard de Palestras Submetidas

**Feature Branch**: `002-add-cfp-dashboard`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description:

> add-cfp-dashboard
> Objetivo: Criar um Dashboard para listar as palestras submetidas.
> Backend (NestJS): Adicionar uma rota GET no cfpController que retorne um array de SpeakerDTO.
> Frontend (Angula 22): Criar cfpDashboardComponent. Injetar o HttpClient para consumir a rota GET. Gerenciar o estado com Sginals (WritableSginal<SpeakerDTO[]>).
> UX/UI (importante): Aplicar HTML semântico (tabela ou lista de cards) e manter rigorosamente a identidade visual, o design e as cores (design Tokens) já estabelecidos no formulário original (CfpFormComponent) para garantir consistência na interface.
> Roteamento: Adicionar a rota path: 'dashboard' apontando para o componente. Adicionar um botão de navegação ao formulário mantendo o mesmo estilo visual

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Consultar as palestras submetidas (Priority: P1)

Uma pessoa abre o dashboard e vê todas as palestras já submetidas, com os dados de cada uma, em uma interface com a mesma aparência do formulário de submissão.

**Why this priority**: É o propósito da funcionalidade. Hoje, as propostas registradas não podem ser consultadas pela interface.

**Independent Test**: Registrar propostas conhecidas, abrir o endereço do dashboard e comparar a lista exibida com as propostas registradas.

**Acceptance Scenarios**:

1. **Given** três propostas registradas, **When** a pessoa abre o dashboard, **Then** as três são exibidas, cada uma com o título da palestra, o nome da pessoa palestrante e a indicação de GDE, da mais recente para a mais antiga, e o total é informado.
2. **Given** nenhuma proposta registrada, **When** a pessoa abre o dashboard, **Then** uma mensagem informa que ainda não há palestras submetidas.
3. **Given** a lista exibida, **When** uma nova proposta é registrada e o dashboard é aberto novamente, **Then** a nova proposta aparece em primeiro lugar.
4. **Given** propostas registradas, **When** uma pessoa sem login consulta a lista, pela página ou diretamente no serviço, **Then** recebe as propostas sem nenhum e-mail.

---

### User Story 2 - Navegar entre o formulário e o dashboard (Priority: P2)

A pessoa vai do formulário ao dashboard, e volta, sem precisar conhecer ou digitar endereços.

**Why this priority**: Torna o dashboard fácil de encontrar, mas ele já é útil quando acessado pelo endereço.

**Independent Test**: A partir do formulário, acionar o controle de navegação, confirmar a chegada ao dashboard e retornar pelo controle correspondente.

**Acceptance Scenarios**:

1. **Given** o formulário aberto, **When** a pessoa aciona o controle de navegação para o dashboard, **Then** o dashboard é exibido e nenhuma proposta é enviada.
2. **Given** o formulário com dados inválidos ou incompletos, **When** a pessoa aciona o controle, **Then** a navegação ocorre normalmente, sem depender da validação.
3. **Given** o dashboard aberto, **When** a pessoa aciona o controle de retorno, **Then** o formulário é exibido em seu estado inicial.
4. **Given** a confirmação de uma proposta, **When** a pessoa aciona o controle para o dashboard, **Then** a proposta recém-enviada consta na lista.

---

### User Story 3 - Compreender a espera e recuperar-se de falhas (Priority: P3)

Quando a lista demora ou não pode ser carregada, a pessoa entende o que está acontecendo e pode tentar de novo.

**Why this priority**: Evita que uma falha seja confundida com a ausência de propostas, mas complementa a consulta principal.

**Independent Test**: Simular lentidão e indisponibilidade do serviço, verificar as mensagens e restabelecer o serviço para uma nova tentativa.

**Acceptance Scenarios**:

1. **Given** o carregamento em andamento, **When** a lista ainda não chegou, **Then** o andamento é indicado e a mensagem de lista vazia não é exibida.
2. **Given** o serviço indisponível, **When** o carregamento falha, **Then** uma mensagem de erro é exibida com a opção de tentar de novo.
3. **Given** a mensagem de erro exibida, **When** o serviço volta e a pessoa tenta de novo, **Then** a lista é exibida e a mensagem de erro desaparece.

### Edge Cases

- Títulos e nomes no tamanho máximo ou sem espaços: são exibidos por inteiro, sem quebrar o layout nem criar rolagem horizontal da página.
- Texto que contém marcação ou código: é exibido como texto comum, nunca interpretado.
- Mesma pessoa com várias palestras, ou propostas com dados idênticos: cada proposta aparece separadamente.
- Dados digitados e ainda não enviados: são descartados ao sair do formulário, sem aviso.
- Proposta registrada com o dashboard já aberto: aparece na próxima abertura ou recarga, não automaticamente.
- Falha ao consultar os registros: a mensagem é genérica, sem dados pessoais nem detalhes internos.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST oferecer uma página de dashboard com endereço próprio, que possa ser aberta diretamente.
- **FR-002**: O dashboard MUST listar todas as propostas registradas, sem omissões nem repetições, e informar o total.
- **FR-003**: Cada item MUST exibir título da palestra, nome da pessoa palestrante e indicação de GDE. A indicação MUST ser compreensível sem depender apenas de cor.
- **FR-004**: As propostas MUST ser exibidas da mais recente para a mais antiga, na ordem de registro.
- **FR-005**: A lista MUST ser pública, sem exigir cadastro ou login, e MUST fornecer de cada proposta somente identificador, título da palestra, nome da pessoa palestrante e indicação de GDE. O e-mail MUST NOT ser fornecido, nem na página nem em consultas feitas diretamente ao serviço.
- **FR-006**: O dashboard MUST apresentar estados distintos de carregamento, lista vazia, erro e lista carregada.
- **FR-007**: Em caso de falha no carregamento, o sistema MUST informar o problema e permitir nova tentativa sem recarregar a página.
- **FR-008**: O formulário e a confirmação de envio MUST oferecer um controle de navegação para o dashboard, e o dashboard MUST oferecer um controle de retorno ao formulário. Acioná-los MUST NOT enviar uma proposta.
- **FR-009**: O dashboard e os controles de navegação MUST usar as mesmas cores, tipografia, espaçamentos, bordas e indicação de foco do formulário, a partir das definições visuais compartilhadas, sem introduzir novos valores.
- **FR-010**: A lista MUST ter estrutura semântica que permita à tecnologia assistiva reconhecer o conjunto, a quantidade de itens e a que se refere cada dado.
- **FR-011**: O dashboard MUST ser operável por teclado e leitor de tela, com mudanças de estado anunciadas, em conformidade com WCAG 2.2 nível AA, e utilizável a partir de 320 px de largura.
- **FR-012**: O dashboard MUST ser somente leitura; consultá-lo MUST NOT alterar propostas.
- **FR-013**: Dados pessoais das pessoas palestrantes MUST NOT aparecer em registros operacionais.
- **FR-014**: A entrega MUST incluir testes automatizados da consulta, inclusive em caso de falha, da ausência de e-mails nos dados fornecidos, dos quatro estados do dashboard e da navegação nos dois sentidos.

### Key Entities

- **Proposta de palestra**: a mesma entidade da funcionalidade 001, sem novos atributos. Reúne identificador, nome e e-mail da pessoa palestrante, título da palestra e indicação de GDE. O dashboard apenas a consulta e não recebe o e-mail.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% das propostas registradas aparecem no dashboard exatamente uma vez, com título, nome e indicação de GDE idênticos aos registrados, e nenhum e-mail é fornecido.
- **SC-002**: Em condições normais de uso e com até 500 propostas, a lista é exibida em até 2 segundos em 95% das aberturas.
- **SC-003**: A pessoa chega ao dashboard a partir do formulário, e volta, com uma única ação em cada sentido.
- **SC-004**: Em 100% das falhas de carregamento, a pessoa vê uma mensagem de erro com opção de nova tentativa, nunca a mensagem de lista vazia.
- **SC-005**: A consulta e a navegação são concluídas somente com teclado e com leitor de tela, sem nenhuma violação de WCAG 2.2 nível AA identificada.
- **SC-006**: Na comparação visual com o formulário, nenhuma cor, tipografia ou medida do dashboard está fora das definições visuais compartilhadas.

## Assumptions

- As restrições técnicas do campo **Input** devem ser tratadas no plano, exceto o retorno do contrato completo de palestrante, substituído pela decisão de 2026-12-27: lista pública, sem e-mail (FR-005).
- Essa decisão abre uma exceção à FR-014 da funcionalidade 001: nome, título e indicação de GDE passam a ser públicos. O e-mail continua protegido por ela.
- Esta funcionalidade depende da 001-add-cfp-feature e substitui a exclusão de "listagem" do escopo dela. As demais exclusões continuam válidas.
- O volume esperado é de até 500 propostas, exibidas em uma única lista.
- Ficam fora do escopo: busca, filtros, ordenação pela pessoa usuária, paginação, exportação, atualização automática, avaliação, edição e exclusão de propostas.
- A data de submissão não é registrada hoje; por isso não é exibida, embora a ordem de registro seja respeitada.
- A interface é em português do Brasil.
