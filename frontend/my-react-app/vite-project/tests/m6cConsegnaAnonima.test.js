// tests/m6cConsegnaAnonima.test.js  [palacan-m6c]
//
// Blocco M, fase M6c: una busta sigillata verso chi ci ha dato la sua chiave di recapito parte con POST /recapito/busta
// SENZA accesso utente (il server non sa chi la manda). Senza chiave, o se il server non la prende: come prima, dal
// canale di presenza.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';

const finti = vi.hoisted(() => ({ presenza: [], anonime: [], esito: true, chiavi: { bea: 'b'.repeat(64) } }));
vi.mock('../src/presenceClient', async (originale) => ({
  ...(await originale()),
  inviaSuPresenza: (m) => { finti.presenza.push(m); return true; },
}));
vi.mock('../src/utils/recapito', async (originale) => ({
  ...(await originale()),
  chiaveRecapitoDi: (nome) => finti.chiavi[nome] || null,
}));
vi.mock('../src/apiService', async (originale) => ({
  ...(await originale()),
  mandaBustaAnonima: async (destinatario, chiave, busta) => { finti.anonime.push({ destinatario, chiave, busta }); return finti.esito; },
}));

import { spedisciAnonima } from '../src/utils/consegnaAnonima';
import { sendMessage } from '../src/wsClient';

const aspetta = () => new Promise((ok) => setTimeout(ok, 10));
const busta = (a) => ({ type: 'to_device', event_type: 'm.sealed', target_username: a, content: { busta: 'QUJD' } });

beforeEach(() => {
  finti.presenza.length = 0;
  finti.anonime.length = 0;
  finti.esito = true;
});

describe('M6c - consegna anonima delle buste', () => {
  it('con la chiave di recapito: parte senza accesso utente, non dalla presenza', async () => {
    expect(sendMessage(busta('bea'))).toBe(true);
    await aspetta();
    expect(finti.anonime).toEqual([{ destinatario: 'bea', chiave: 'b'.repeat(64), busta: 'QUJD' }]);
    expect(finti.presenza).toEqual([]);
  });

  it('senza chiave di recapito: dal canale di presenza, come prima', async () => {
    expect(sendMessage(busta('cia'))).toBe(true);
    await aspetta();
    expect(finti.anonime).toEqual([]);
    expect(finti.presenza).toHaveLength(1);
  });

  it('il server non la prende: ripiega sulla presenza', async () => {
    finti.esito = false;
    expect(sendMessage(busta('bea'))).toBe(true);
    await aspetta();
    expect(finti.anonime).toHaveLength(1);
    expect(finti.presenza).toEqual([busta('bea')]);
  });

  it('solo buste sigillate con una busta vera; mai un\'eccezione', () => {
    const chiaveDi = () => 'k'.repeat(64);
    const api = { mandaBustaAnonima: vi.fn(async () => true) };
    expect(spedisciAnonima({ type: 'to_device', event_type: 'm.room_key', target_username: 'bea', content: {} }, undefined, { chiaveDi, api })).toBe(false);
    expect(spedisciAnonima({ type: 'room_encrypted' }, undefined, { chiaveDi, api })).toBe(false);
    expect(spedisciAnonima({ ...busta('bea'), content: {} }, undefined, { chiaveDi, api })).toBe(false);
    expect(spedisciAnonima(null, undefined, { chiaveDi, api })).toBe(false);
    expect(spedisciAnonima(busta('bea'), undefined, { chiaveDi: () => { throw new Error('x'); }, api })).toBe(false);
    expect(api.mandaBustaAnonima).not.toHaveBeenCalled();
  });

  it('collegamenti: chiave di recapito dal dispositivo, rotta senza accesso', () => {
    expect(readFileSync('src/utils/recapito.js', 'utf8')).toContain('export function chiaveRecapitoDi(nome)');
    expect(readFileSync('src/apiService.js', 'utf8')).toContain('`${API_URL}/recapito/busta`');
    expect(readFileSync('src/wsClient.js', 'utf8')).toContain('spedisciAnonima(message,');
  });
});
