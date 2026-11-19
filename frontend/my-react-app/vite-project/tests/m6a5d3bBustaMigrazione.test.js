// tests/m6a5d3bBustaMigrazione.test.js  [palacan-m6a5d3b]
//
// Busta di migrazione: la chiude il server (backend/utils/busta_migrazione.py, stesso sigillo v1 dell'app) con l'elenco
// delle chat private di chi non ha aperto l'app nel periodo di transizione. La busta qui sotto e' stata sigillata DAL
// CODICE PYTHON del server con una chiave di prova: se l'app la apre, i due lati parlano lo stesso formato.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';

const F = {"d": "AQIDBAUGBwgJCgsMDQ4PEBESExQVFhcYGRobHB0eHyA", "x": "B6N8vBQgk8i3VdwbEOhstCY3StFqqFPtC9_AsrhtHHw", "pub": "B6N8vBQgk8i3VdwbEOhstCY3StFqqFPtC9/AsrhtHHw=", "busta": "AbG+WW8k3hFztkU9Ld5+DYptbUO4RlvVOQoTbd7VIlRwtfoAbuq8iCTkBW5AUOFKa7TWADioWFJ1qjfAbKFRaZgnSBtZjRRJxI4f2qVgEYwSVHTpKCTKNp0baPCi6OgQgQOzQPKtFZyGr4/4sw96UyJEMTIL72rMp++8lbRKoFZI+iIcrscPFkGblz2Ww5ueTQcch1nTaKi804g4mLOgfMtY7EtZbCRkTFPHtdme19koUovvW2D1YMWmR6d61N3lIwbaHV5ueRmRAWUjwkvRuuaOiJvnXFKrfXmutMhTEFPgzFz6BwsbjzG0RCkZyvcspbPb7zCN7YIT+eabYbrhmqalAg/5WWWPIGqFQu4MeajSvXI=", "stanze": [{"id": "11111111-2222-4333-8444-555555555555", "tipo": "direct", "con": "bea"}, {"id": "11111111-2222-4333-8444-666666666666", "tipo": "consumer"}]};

vi.mock('../src/utils/busta', () => ({
  bustaSupportata: async () => true,
  bustaPubblica: async () => F.pub,
  chiavePrivataBusta: async () => crypto.subtle.importKey('jwk', { kty: 'OKP', crv: 'X25519', d: F.d, x: F.x }, { name: 'X25519' }, false, ['deriveBits']),
  semeBustaPq: async () => null,
}));
vi.mock('../src/wsClient', () => ({ sendToDevice: vi.fn(), sendMessage: vi.fn() }));
vi.mock('../src/apiService', () => ({}));
vi.mock('../src/crypto/olm.js', () => ({ default: { init: async () => {} } }));
vi.mock('../src/utils/bustaFirmata', () => ({ valutaBusta: async () => 'ok' }));
vi.mock('../src/utils/segretiStanze', () => ({ segretoConfermato: () => null }));
vi.mock('../src/utils/nomiStanze', () => ({ nomeLocale: () => null, utenteCorrenteNomi: () => 'ada' }));
const elenco = vi.hoisted(() => ({ applicate: [], senza: [], con: [] }));
vi.mock('../src/utils/elencoStanze', () => ({
  applicaElenco: async (x) => { elenco.applicate.push(...x); return x; },
  segnaSenzaIscrizioni: async (id) => { elenco.senza.push(id); return true; },
  segnaCon: (id, chi) => { elenco.con.push([id, chi]); return true; },
}));

import { apriBustaMigrazione } from '../src/utils/busteSigillate';
import { ricordaChatMigrate } from '../src/utils/chatMigrate';

describe('M6a5d3b - busta di migrazione', () => {
  it('la busta sigillata dal server si apre: elenco delle chat private', async () => {
    const stanze = await apriBustaMigrazione('ada', { content: { busta: F.busta } });
    expect(stanze).toEqual([
      { id: F.stanze[0].id, tipo: 'direct', con: 'bea' },
      { id: F.stanze[1].id, tipo: 'consumer', con: null },
    ]);
  });

  it('solo per chi e\' scritta, e solo una busta di migrazione', async () => {
    expect(await apriBustaMigrazione('bea', { content: { busta: F.busta } })).toBe(null);
    expect(await apriBustaMigrazione('ada', { content: { busta: 'AQ' + F.busta.slice(2) } })).toBe(null);
    expect(await apriBustaMigrazione('ada', {})).toBe(null);
  });

  it('le chat si ricordano sul dispositivo (senza iscrizioni, con chi per le dirette)', async () => {
    const stanze = await apriBustaMigrazione('ada', { content: { busta: F.busta } });
    expect(await ricordaChatMigrate(stanze)).toBe(2);
    expect(elenco.applicate.map((s) => [s.id, s.room_kind, s.workspace_id])).toEqual([[F.stanze[0].id, 'direct', null], [F.stanze[1].id, 'consumer', null]]);
    expect(elenco.senza).toEqual([F.stanze[0].id, F.stanze[1].id]);
    expect(elenco.con).toEqual([[F.stanze[0].id, 'bea']]);
    expect(await ricordaChatMigrate([])).toBe(0);
  });

  it('collegamento: l\'app prova la busta di migrazione quando non e\' una busta di un utente', () => {
    const app = readFileSync('src/App.jsx', 'utf8');
    expect(app).toContain('const migrate = await apriBustaMigrazione(username, data);');
    expect(app).toContain("import { apriBustaMigrazione } from './utils/busteSigillate';");
  });
});
