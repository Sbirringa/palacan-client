// tests/m6a5d2aBusteUnaVolta.test.js  [palacan-m6a5d2a]
//
// La stessa busta arrivata due volte (presenza e stanza) si apre una volta sola; la seconda si riconferma soltanto.
// Se la prima apertura non si e' conclusa con una conferma, la copia successiva si apre (nessuna busta persa).
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';

vi.mock('../src/presenceClient', () => ({ inviaSuPresenza: () => true }));

import { apriUnaVolta, prendiBusta, segnaConfermata, giaConfermata, idBusta, _azzeraPerProve } from '../src/utils/busteUnaVolta';
import { sendAck } from '../src/wsClient';

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

describe('M6a5d2a - una busta si apre una volta sola', () => {
  beforeEach(() => _azzeraPerProve());

  it('due copie insieme: la seconda aspetta la prima e, se confermata, non si riapre', async () => {
    const aperte = [];
    const riconferme = [];
    const apri = async (e) => { aperte.push(e.via); await pausa(20); segnaConfermata(e.id); };
    const riconferma = (id) => riconferme.push(id);
    await Promise.all([
      apriUnaVolta({ id: 'b1', via: 'presenza' }, apri, riconferma),
      apriUnaVolta({ id: 'b1', via: 'stanza' }, apri, riconferma),
    ]);
    expect(aperte).toEqual(['presenza']);
    expect(riconferme).toEqual(['b1']);
    expect(await apriUnaVolta({ id: 'b1', via: 'dopo' }, apri, riconferma)).toBe(false);
    expect(riconferme).toEqual(['b1', 'b1']);
  });

  it('prima apertura senza conferma (es. account non pronto): la copia dopo si apre; senza id: sempre', async () => {
    const aperte = [];
    await apriUnaVolta({ id: 'b2' }, async () => { aperte.push(1); });
    await apriUnaVolta({ id: 'b2' }, async () => { aperte.push(2); });
    await apriUnaVolta({}, async () => { aperte.push(3); });
    await apriUnaVolta({}, async () => { aperte.push(4); });
    expect(aperte).toEqual([1, 2, 3, 4]);
    await expect(apriUnaVolta({ id: 'b3' }, async () => { throw new Error('x'); })).rejects.toThrow('x');
    const fine = await prendiBusta({ id: 'b3' });  // un errore non blocca le copie successive
    expect(typeof fine).toBe('function');
    fine();
    expect(idBusta({ event_id: 'e' })).toBe('e');
    expect(idBusta(null)).toBe(null);
  });

  it('sendAck segna la busta come confermata (da qualunque canale)', () => {
    sendAck({ eventId: 'b4', clientMsgId: null });
    expect(giaConfermata('b4')).toBe(true);
  });

  it('collegamenti: le due strade (presenza e stanza) passano dal controllo', () => {
    const app = readFileSync('src/App.jsx', 'utf8');
    expect(app).toContain("import { apriUnaVolta, prendiBusta } from './utils/busteUnaVolta';");
    expect(app.split('apriUnaVolta({ ...data, meta: { isToDevice: true }, _meta: { isToDevice: true } }, handleToDeviceEvent').length - 1).toBe(2);
    expect(app).toContain('const fineBusta = await prendiBusta(data, (id, d) => sendAck(');
    expect(readFileSync('src/wsClient.js', 'utf8')).toContain('segnaConfermata(eventId);  // [palacan-m6a5d2a]');
  });
});
