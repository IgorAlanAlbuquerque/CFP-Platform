# Feature Specification: Submissão de Palestras (Call for Papers)

**Feature Branch**: `001-add-cfp-feature`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description:

> change-id: add-cfp-feature
> Objetivo: Implementar o modulo de submissão de palestras (call for papers).
> Regras Estritas de Arquitetura:
> Frontend: Angular 21 em apps/frontend. Uso obrigatório de Standalone Components, Signals para gestão de estado e WAI-ARIA para acessibilidade.
> Backend: NestJS em apps/api. Uso de @Body() com validação estrita via class-validator.
> Shared: Ambos devem consumir o contrato SpeakerDTO exportado da lib shared-types.
> Qualidade (Testes Unitários Obrigatórios): O plano DEVE prever a criação de testes com Jest. O NestJS precisa de testes garantindo que payloads invalidos sejam rejeitados (400 Bad Request). O Angular precisa de testes validando o estado inicial do Sginal e o bloqueio do botão de envio.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Submeter uma palestra (Priority: P1)

Uma pessoa palestrante abre a página de submissão, informa nome, e-mail e título da palestra, indica se é Google Developer Expert (GDE) e envia. Ao final, recebe a confirmação de que a proposta foi recebida, com um identificador.

**Why this priority**: É o propósito do módulo. Sem ela, não há call for papers.

**Independent Test**: Preencher o formulário com dados válidos, enviar e verificar que a confirmação com identificador aparece e que a proposta foi registrada com os dados informados.

**Acceptance Scenarios**:

1. **Given** a página recém-aberta, **When** nada foi preenchido, **Then** os campos de texto estão vazios, a opção GDE está desmarcada, nenhum erro é exibido e o envio está bloqueado.
2. **Given** todos os campos obrigatórios válidos, **When** a pessoa envia, **Then** a proposta é registrada uma única vez e a confirmação com o identificador é exibida.
3. **Given** um envio em andamento, **When** a pessoa tenta enviar de novo, **Then** o envio permanece bloqueado, o andamento é indicado e nenhuma proposta adicional é criada.
4. **Given** a confirmação exibida, **When** a pessoa escolhe submeter outra palestra, **Then** o formulário volta ao estado inicial.
5. **Given** uma proposta confirmada, **When** o serviço é reiniciado, **Then** a proposta continua registrada com os mesmos dados e identificador.

---

### User Story 2 - Corrigir erros e recuperar-se de falhas (Priority: P2)

A pessoa informa dados incompletos ou inválidos, ou o serviço falha durante o envio. Ela entende o que aconteceu, corrige ou tenta de novo, sem perder o que digitou.

**Why this priority**: Evita propostas inutilizáveis e abandono, mas depende do fluxo principal.

**Independent Test**: Informar valores inválidos em cada campo e verificar mensagens e bloqueio; enviar dados inválidos diretamente ao serviço e verificar a recusa; simular indisponibilidade e verificar que os dados permanecem.

**Acceptance Scenarios**:

1. **Given** um campo obrigatório vazio ou inválido, **When** a pessoa sai do campo, **Then** uma mensagem junto ao campo explica como corrigi-lo e o envio continua bloqueado.
2. **Given** um campo com erro, **When** o valor passa a ser válido, **Then** a mensagem desaparece e, se todos os campos forem válidos, o envio é liberado.
3. **Given** dados inválidos enviados sem passar pela página, **When** o serviço os recebe, **Then** a submissão é recusada como requisição inválida, os campos com problema são indicados e nada é registrado.
4. **Given** dados válidos preenchidos, **When** o envio falha por indisponibilidade ou perda de conexão, **Then** uma mensagem de erro é exibida, os dados são mantidos e é possível tentar de novo.

---

### User Story 3 - Submeter usando tecnologia assistiva (Priority: P3)

Uma pessoa que usa apenas teclado ou leitor de tela conclui a submissão com a mesma autonomia das demais, sendo informada de erros, do andamento e do resultado.

**Why this priority**: É a verificação completa da acessibilidade de ponta a ponta. A prioridade ordena a validação e não torna os requisitos de acessibilidade opcionais: eles valem para as histórias 1 e 2.

**Independent Test**: Concluir uma submissão, incluindo a correção de um erro, somente com teclado e depois com leitor de tela.

**Acceptance Scenarios**:

1. **Given** a página aberta, **When** a pessoa navega somente por teclado, **Then** alcança e opera todos os controles disponíveis em ordem lógica e com foco visível.
2. **Given** um campo com erro, **When** o leitor de tela chega a ele, **Then** são anunciados rótulo, obrigatoriedade, estado inválido e mensagem de erro.
3. **Given** um envio, **When** ele inicia, é concluído ou falha, **Then** a mudança é anunciada sem que a pessoa precise procurá-la.
4. **Given** o envio bloqueado, **When** a pessoa usa leitor de tela, **Then** consegue perceber que ele está bloqueado e que os campos obrigatórios precisam ser preenchidos corretamente.

### Edge Cases

- Campo preenchido só com espaços: é tratado como vazio. Espaços no início e no fim são descartados antes da validação e do registro.
- Valor exatamente no limite de tamanho: é aceito. Um caractere além do limite: é recusado.
- Nomes e títulos com acentos, apóstrofos, hífens ou emojis: são aceitos e preservados.
- Texto que contém marcação ou código: é exibido como texto comum, nunca interpretado.
- Submissão com informações não previstas ou com identificador escolhido por quem envia: é recusada.
- Indicação de GDE ausente ou diferente de sim/não em um envio direto ao serviço: é recusada.
- Falha ao registrar uma proposta válida: nenhuma confirmação é exibida e a pessoa é orientada a tentar de novo.
- Mesma pessoa com várias palestras: cada envio gera uma proposta distinta.
- Recusa do serviço após a página considerar os dados válidos: os erros são exibidos e os dados, mantidos.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST oferecer uma página pública de submissão, sem exigir cadastro ou login.
- **FR-002**: O formulário MUST coletar nome, e-mail, título da palestra e indicação de GDE, e nenhum outro dado.
- **FR-003**: Nome (2 a 100 caracteres), e-mail (formato válido, até 254 caracteres) e título (5 a 150 caracteres) MUST ser obrigatórios.
- **FR-004**: A indicação de GDE MUST ser uma resposta sim/não, com "não" como valor inicial.
- **FR-005**: O envio MUST ficar bloqueado enquanto houver campo obrigatório inválido ou envio em andamento.
- **FR-006**: O sistema MUST exibir, junto a cada campo inválido já visitado, uma mensagem que explique como corrigi-lo.
- **FR-007**: O serviço MUST validar toda submissão pelas mesmas regras, independentemente da validação feita na página.
- **FR-008**: O serviço MUST recusar como requisição inválida toda submissão com dados ausentes, de tipo incorreto, fora das regras ou não previstos, indicando os campos com problema e sem registrar nada.
- **FR-009**: O sistema MUST atribuir um identificador único a cada proposta aceita. Quem envia MUST NOT poder defini-lo.
- **FR-010**: O sistema MUST registrar cada proposta aceita com os dados informados em armazenamento durável, que preserve as propostas após reinício ou atualização do serviço. A confirmação MUST ser exibida somente depois de concluído o registro.
- **FR-011**: O sistema MUST confirmar a submissão aceita exibindo o identificador e permitir iniciar outra.
- **FR-012**: Em caso de falha, o sistema MUST informar o problema, manter os dados preenchidos e permitir nova tentativa.
- **FR-013**: O fluxo completo MUST ser operável por teclado e leitor de tela, em conformidade com WCAG 2.2 nível AA, e utilizável a partir de 320 px de largura.
- **FR-014**: Dados pessoais das pessoas palestrantes MUST NOT aparecer em registros operacionais nem ser expostos a terceiros.
- **FR-015**: A entrega MUST incluir testes automatizados que comprovem, no mínimo, o estado inicial do formulário, o bloqueio do envio e a recusa de submissões inválidas.

### Key Entities

- **Proposta de palestra**: uma submissão ao call for papers. Reúne identificador atribuído pelo sistema, nome e e-mail da pessoa palestrante, título da palestra e indicação de GDE. Cada proposta representa uma palestra; o mesmo e-mail pode constar em várias.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Uma pessoa com os dados em mãos conclui a submissão em menos de 2 minutos.
- **SC-002**: Em teste de usabilidade, pelo menos 90% das pessoas concluem a submissão na primeira tentativa, sem ajuda.
- **SC-003**: 100% das submissões que violam alguma regra de validação são recusadas e nenhuma é registrada.
- **SC-004**: 100% das submissões confirmadas correspondem a exatamente uma proposta registrada, inclusive após reinício do serviço.
- **SC-005**: Em condições normais de uso, 95% dos envios válidos recebem confirmação em até 2 segundos.
- **SC-006**: O fluxo completo é concluído somente com teclado e com leitor de tela, sem nenhuma violação de WCAG 2.2 nível AA identificada.
- **SC-007**: Após uma falha de envio, 100% dos dados preenchidos continuam disponíveis para nova tentativa.

## Assumptions

- As restrições técnicas do campo **Input** são obrigatórias e devem ser tratadas no plano, exceto a versão do framework do frontend e a ferramenta de testes do frontend, substituídas pelas decisões de 2026-12-27 em [checklists/requirements.md](checklists/requirements.md).
- Os campos seguem o contrato de palestrante já existente. Resumo, trilha, duração e biografia não fazem parte dele e ficam fora do escopo.
- O projeto ainda não tem armazenamento durável; a escolha da solução cabe ao plano.
- Os limites de tamanho são valores padrão propostos nesta especificação.
- A condição de GDE é autodeclarada, sem verificação.
- O call for papers está sempre aberto: datas de abertura e encerramento ficam fora do escopo.
- Também ficam fora do escopo: listagem e avaliação de propostas, edição ou cancelamento, envio de e-mails e proteção contra envios automatizados.
- A interface é em português do Brasil.
