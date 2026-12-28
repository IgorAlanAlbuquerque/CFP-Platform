describe('Cadastro de Evento', () => {
  beforeEach(() => {
    cy.visit('/event/new');
  });

  it('registers a valid event and shows the confirmation', () => {
    cy.get('#nome').type('Centro de Convenções');
    cy.get('#endereco').type('Rua das Flores, 100');
    cy.get('#capacidade').type('500');
    cy.get('#data').type('2030-05-20');

    cy.get('button[type="submit"]').should('be.enabled').click();

    cy.get('#success-title')
      .should('be.visible')
      .and('contain.text', 'Evento cadastrado');
    cy.contains('strong', 'Centro de Convenções').should('be.visible');
    cy.get('form').should('not.exist');
  });

  it('rejects an empty form with one message per field', () => {
    cy.get('.error').should('not.exist');
    cy.get('button[type="submit"]').should('be.disabled');

    // The button is disabled, so the form itself is submitted
    cy.get('form').submit();

    cy.get('#nome-error')
      .should('be.visible')
      .and('contain.text', 'Informe o nome do evento, com 2 a 100 caracteres.');
    cy.get('#endereco-error')
      .should('be.visible')
      .and(
        'contain.text',
        'Informe o endereço do evento, com 2 a 200 caracteres.',
      );
    cy.get('#capacidade-error')
      .should('be.visible')
      .and(
        'contain.text',
        'Informe uma capacidade inteira entre 1 e 1.000.000 de pessoas.',
      );
    cy.get('#data-error')
      .should('be.visible')
      .and('contain.text', 'Informe uma data válida no formato AAAA-MM-DD.');

    cy.get('form').should('be.visible');
    cy.get('#success-title').should('not.exist');
  });
});
