import type { EventDTO } from 'shared-types';
import { EventsService } from './events.service';

const EVENT: EventDTO = {
  nome: 'Centro de Convenções',
  endereco: 'Rua das Flores, 100',
  capacidade: 500,
  data: '2026-12-31',
};

describe('EventsService', () => {
  it('stores events in memory in registration order', () => {
    const service = new EventsService();

    const first = service.create(EVENT);
    const second = service.create({
      ...EVENT,
      nome: 'Auditório Principal',
    });

    expect(first).toEqual(EVENT);
    expect(service.findAll()).toEqual([
      EVENT,
      { ...EVENT, nome: 'Auditório Principal' },
    ]);
    expect(second.nome).toBe('Auditório Principal');
  });

  it('keeps the stored events isolated from returned copies', () => {
    const service = new EventsService();
    const saved = service.create(EVENT);
    const listed = service.findAll();

    saved.nome = 'Alterado';
    listed[0].capacidade = 1;

    expect(service.findAll()).toEqual([EVENT]);
  });
});
