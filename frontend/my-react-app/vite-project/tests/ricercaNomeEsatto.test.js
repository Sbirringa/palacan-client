// tests/ricercaNomeEsatto.test.js  [palacan-ricerca-esatta]
//
// Le due ricerche di persone si comportano allo stesso modo: solo il nome utente esatto (maiuscole e spazi ai lati a
// parte), niente nomi "simili". Sotto i due campi una frase tradotta lo spiega.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';

const stato = vi.hoisted(() => ({ azienda: null }));
vi.mock('../src/secureStorage', () => ({
  getSecureItem: async (k) => (k === 'workspace_id' ? stato.azienda : null),
  setSecureItem: async () => {},
}));

import { _usaArchivio } from '../src/utils/cronologiaLocale';
import { impostaUtenteNomi, dimenticaNomi } from '../src/utils/nomiStanze';
import * as api from '../src/apiService';

function archivioPerUtente() {
  const utenti = new Map();
  return (u) => {
    if (!utenti.has(u)) utenti.set(u, { stanze: new Map(), chiavi: new Map() });
    const d = utenti.get(u);
    return {
      leggi: async (s, k) => d[s].get(k),
      scrivi: async (s, k, v) => { d[s].set(k, v); },
      cancella: async () => { utenti.delete(u); return true; },
    };
  };
}

const risposta = (dati) => new Response(JSON.stringify(dati), { status: 200, headers: { 'Content-Type': 'application/json' } });
const RUBRICA = [{ id: 'b0b', username: 'Bob' }, { id: 'r0b', username: 'roberto' }, { id: 'b0b2', username: 'bobby' }, { id: 'ca7', username: 'carla' }];
const nomi = (elenco) => elenco.map((c) => c.username);

beforeAll(() => {
  if (!globalThis.crypto || !globalThis.crypto.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
});
beforeEach(async () => {
  _usaArchivio(archivioPerUtente());
  dimenticaNomi();
  stato.azienda = null;
  await impostaUtenteNomi('alice');
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    const via = String(url).replace(/^https?:\/\/[^/]+/, '').split('?')[0];
    if (via.endsWith('/contacts/')) return risposta(RUBRICA);
    return risposta({ ok: true });
  });
});
afterEach(() => vi.restoreAllMocks());

describe('ricerca tra i propri contatti: solo il nome esatto', () => {
  it('pezzi di nome non trovano niente', async () => {
    expect(await api.cercaTraIContatti('bo', 't')).toEqual([]);
    expect(await api.cercaTraIContatti('rob', 't')).toEqual([]);
    expect(await api.cercaTraIContatti('arl', 't')).toEqual([]);
  });

  it('il nome esatto si trova, senza badare a maiuscole e spazi ai lati; solo quello', async () => {
    expect(nomi(await api.cercaTraIContatti('bob', 't'))).toEqual(['Bob']);
    expect(nomi(await api.cercaTraIContatti('  BOB ', 't'))).toEqual(['Bob']);
    expect(nomi(await api.cercaTraIContatti('Bobby', 't'))).toEqual(['bobby']);
  });

  it('campo vuoto o solo spazi: niente', async () => {
    expect(await api.cercaTraIContatti('', 't')).toEqual([]);
    expect(await api.cercaTraIContatti('   ', 't')).toEqual([]);
    expect(await api.cercaTraIContatti(null, 't')).toEqual([]);
  });

  it('aziendali: stessa regola sulla rubrica del server', async () => {
    stato.azienda = 'w1';
    expect(nomi(await api.cercaTraIContatti('CARLA', 't'))).toEqual(['carla']);
    expect(await api.cercaTraIContatti('car', 't')).toEqual([]);
  });
});

describe('collegamenti: Dashboard e traduzioni', () => {
  it('la Dashboard usa la ricerca esatta e mostra la frase sotto i due campi', () => {
    const dash = readFileSync('src/pages/Dashboard.jsx', 'utf8');
    expect(dash).toContain('return await apiService.cercaTraIContatti(query, authToken);');
    expect(dash).not.toContain(".toLowerCase().includes(q)");
    expect(dash).toContain("t('dashboard.add_friend_panel.exact_name_hint')");
    expect(dash).toContain("t('dashboard.contact_requests.exact_name_hint')");
  });

  it('la frase c\'e\' in tutte e 5 le lingue, diversa dall\'inglese tranne che in inglese', () => {
    const lingue = ['it', 'en', 'de', 'es', 'fr'];
    const testi = Object.fromEntries(lingue.map((l) => [l, JSON.parse(readFileSync(`src/locales/${l}.json`, 'utf8'))]));
    for (const l of lingue) {
      for (const pannello of ['add_friend_panel', 'contact_requests']) {
        const frase = testi[l].dashboard[pannello].exact_name_hint;
        expect(typeof frase === 'string' && frase.length > 20, `${l}.${pannello}`).toBe(true);
        if (l !== 'en') expect(frase).not.toBe(testi.en.dashboard[pannello].exact_name_hint);
      }
    }
  });
});
