import { SUBMISSION_RULES, trimSubmissionText } from './submission-rules';

const accepts = (field: keyof typeof SUBMISSION_RULES, value: string) =>
  SUBMISSION_RULES[field].pattern.test(trimSubmissionText(value));

const emailWithLength = (length: number) => {
  const domain = '@example.com';
  return 'a'.repeat(length - domain.length) + domain;
};

describe('trimSubmissionText', () => {
  it('removes only leading and trailing whitespace', () => {
    expect(trimSubmissionText('  Ana  Souza\t\n')).toBe('Ana  Souza');
  });
});

describe('SUBMISSION_RULES', () => {
  it.each([
    ['name', 1, false],
    ['name', 2, true],
    ['name', 100, true],
    ['name', 101, false],
    ['talkTitle', 4, false],
    ['talkTitle', 5, true],
    ['talkTitle', 150, true],
    ['talkTitle', 151, false],
  ] as const)('%s with %i characters: accepted = %s', (field, length, ok) => {
    expect(accepts(field, 'a'.repeat(length))).toBe(ok);
    // An emoji outside the BMP counts as one character, not two.
    expect(accepts(field, '🎤'.repeat(length))).toBe(ok);
  });

  it('ignores surrounding whitespace when measuring length', () => {
    expect(accepts('name', ` ${'a'.repeat(100)} `)).toBe(true);
    expect(accepts('name', ' a ')).toBe(false);
  });

  it.each(['name', 'email', 'talkTitle'] as const)(
    '%s rejects empty, blank and multi-line values',
    (field) => {
      expect(accepts(field, '')).toBe(false);
      expect(accepts(field, ' \t\n ')).toBe(false);
      expect(accepts(field, 'ana@example.com\nana@example.com')).toBe(false);
    }
  );

  it.each(["João D'Ávila", 'Ana-Lúcia Conceição', '李小龙'])(
    'accepts the name %s',
    (name) => {
      expect(accepts('name', name)).toBe(true);
    }
  );

  it.each([
    'ana@example.com',
    'ana.souza+cfp@mail.example.com.br',
    emailWithLength(254),
  ])('accepts the email %s', (email) => {
    expect(accepts('email', email)).toBe(true);
  });

  it.each([
    'ana',
    'ana@',
    '@example.com',
    'ana@example',
    'a@b..c',
    'a@b.',
    'a@.b',
    'a@b@example.com',
    'ana souza@example.com',
    emailWithLength(255),
  ])('rejects the email %s', (email) => {
    expect(accepts('email', email)).toBe(false);
  });

  it('gives the same answer when a pattern is reused', () => {
    expect(accepts('email', 'ana@example.com')).toBe(true);
    expect(accepts('email', 'ana@example.com')).toBe(true);
  });

  it('describes how to fix every field', () => {
    expect(SUBMISSION_RULES.name.message).toContain('2 a 100 caracteres');
    expect(SUBMISSION_RULES.email.message).toContain('254 caracteres');
    expect(SUBMISSION_RULES.talkTitle.message).toContain('5 a 150 caracteres');
  });
});
