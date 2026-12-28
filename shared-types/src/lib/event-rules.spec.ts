import {
  EVENT_CAPACITY,
  EVENT_RULES,
  isValidEventCapacity,
  isValidEventDate,
  trimEventText,
} from './event-rules';

const accepts = (field: keyof typeof EVENT_RULES, value: string) =>
  EVENT_RULES[field].pattern.test(trimEventText(value));

describe('trimEventText', () => {
  it('removes only leading and trailing whitespace', () => {
    expect(trimEventText('  Centro de Convenções\t\n')).toBe(
      'Centro de Convenções',
    );
  });
});

describe('EVENT_RULES', () => {
  it.each([
    ['nome', 1, false],
    ['nome', 2, true],
    ['nome', 100, true],
    ['nome', 101, false],
    ['endereco', 1, false],
    ['endereco', 2, true],
    ['endereco', 200, true],
    ['endereco', 201, false],
  ] as const)('%s with %i characters: accepted = %s', (field, length, ok) => {
    expect(accepts(field, 'a'.repeat(length))).toBe(ok);
    expect(accepts(field, '🎤'.repeat(length))).toBe(ok);
  });

  it.each(['nome', 'endereco'] as const)(
    '%s rejects empty, blank and multi-line values',
    (field) => {
      expect(accepts(field, '')).toBe(false);
      expect(accepts(field, ' \t\n ')).toBe(false);
      expect(accepts(field, 'Rua A\nRua B')).toBe(false);
    }
  );

  it('describes how to fix every field', () => {
    expect(EVENT_RULES.nome.message).toContain('2 a 100 caracteres');
    expect(EVENT_RULES.endereco.message).toContain('2 a 200 caracteres');
    expect(EVENT_RULES.data.message).toContain('AAAA-MM-DD');
  });
});

describe('isValidEventDate', () => {
  it.each(['2026-01-01', '2026-12-31', '2028-02-29', '0001-01-01', '0099-12-31'])(
    'accepts %s',
    (date) => {
      expect(isValidEventDate(date)).toBe(true);
    },
  );

  it.each([
    '',
    '31/12/2026',
    '2026-13-01',
    '2026-02-29',
    '0000-01-01',
    '0099-02-29',
    '2026-04-31',
    '2026-1-1',
    '2026-12-31T10:00:00Z',
  ])('rejects %s', (date) => {
    expect(isValidEventDate(date)).toBe(false);
  });
});

describe('isValidEventCapacity', () => {
  it.each([EVENT_CAPACITY.min, 100, EVENT_CAPACITY.max])(
    'accepts %i',
    (capacity) => {
      expect(isValidEventCapacity(capacity)).toBe(true);
    },
  );

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '100', null])(
    'rejects %s',
    (capacity) => {
      expect(isValidEventCapacity(capacity)).toBe(false);
    },
  );
});
