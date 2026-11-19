// tests/m6eBlocchiLocali.test.js  [palacan-m6e]
//
// Blocco M, fase M6e: per gli utenti Free chi hai bloccato vive sul dispositivo (cifrato, nel backup); il server non lo
// sa. Periodi in numeri d'ordine della chat diretta come prima; le copie di prima restano aggiornate; i segnali di
// chiamata di un bloccato si scartano sul dispositivo.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';

const stato = vi.hoisted(() => ({ azienda: null }));
vi.mock('../src/secureStorage', () => ({
  getSecureItem: async (k) => (k === 'workspace_id' ? stato.azienda : null),
  setSecureItem: async () => {},
}));

import { _usaArchivio, leggiDato } from '../src/utils/cronologiaLocale';
import { impostaUtenteNomi, dimenticaNomi } from '../src/utils/nomiStanze';
import { VOCE_BLOCCHI, bloccaSulDispositivo, bloccatiSulDispositivo } from '../src/utils/blocchiLocali';
import { impostaBloccati, bloccatoAdesso, messaggioDaBloccato, ricordaNumeri, _dimenticaNumeri } from '../src/utils/bloccati';
import { riceviBustaContatto } from '../src/utils/richiesteContatto';
import { VOCI_DATI_PERSONALI } from '../src/utils/datiPersonali';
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

const risposta = (dati, stato_ = 200) => new Response(JSON.stringify(dati), { status: stato_, headers: { 'Content-Type': 'application/json' } });
const DIRETTA = { id: '33333333-3333-3333-3333-333333333333', name: '', room_kind: 'direct', is_corporate: false, workspace_id: null, participant_usernames: ['bob'], ultimo_numero: 7 };
const BOB = { id: 'id-bob', username: 'bob' };

let chiamate;
let periodiServer;
let bloccatiServer;
beforeAll(() => {
  if (!globalThis.crypto || !globalThis.crypto.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
});
beforeEach(async () => {
  _usaArchivio(archivioPerUtente());
  dimenticaNomi();
  _dimenticaNumeri();
  impostaBloccati([]);
  stato.azienda = null;
  DIRETTA.ultimo_numero = 7;
  await impostaUtenteNomi('alice');
  chiamate = [];
  periodiServer = [];
  bloccatiServer = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opzioni = {}) => {
    const via = String(url).replace(/^https?:\/\/[^/]+/, '').split('?')[0];
    chiamate.push(`${opzioni.method || 'GET'} ${via}`);
    if (via.endsWith('/rooms/')) return risposta([DIRETTA]);
    if (via.endsWith('/users/block-periods')) return risposta(periodiServer);
    if (via.endsWith('/users/blocked')) return risposta(bloccatiServer);
    return risposta({ ok: true });
  });
});
afterEach(() => vi.restoreAllMocks());

const alServer = (re) => chiamate.filter((c) => re.test(c));

describe('M6e - blocchi dei Free sul dispositivo', () => {
  it('bloccare: niente al server; il periodo parte dal numero d\'ordine della chat diretta; elenco nella forma di prima', async () => {
    expect(await api.blockUser(BOB.id, 't', BOB)).toEqual({ blocked_user_id: 'id-bob', blocked: true });
    expect(alServer(/\/users\/id-bob\/block/)).toEqual([]);
    expect(await api.getBlockedUsers('t')).toEqual([{ id: 'id-bob', username: 'bob' }]);
    expect(await api.getBlockPeriods('t')).toEqual([{ username: 'bob', blocked_at: null, unblocked_at: null, dal_seq: 7, al_seq: null, attivo: true }]);
    expect(VOCI_DATI_PERSONALI).toContain(VOCE_BLOCCHI);
  });

  it('sbloccare (anche dal pannello, solo con l\'id): periodo chiuso, i messaggi scritti durante restano nascosti', async () => {
    await api.blockUser(BOB.id, 't', BOB);
    DIRETTA.ultimo_numero = 12;
    expect((await api.unblockUser('id-bob', 't')).blocked).toBe(false);
    expect(alServer(/\/users\/id-bob\/block/)).toEqual([]);
    expect(await api.getBlockedUsers('t')).toEqual([]);
    const periodi = await api.getBlockPeriods('t');
    expect(periodi).toEqual([{ username: 'bob', blocked_at: null, unblocked_at: null, dal_seq: 7, al_seq: 12, attivo: false }]);
    impostaBloccati(periodi);
    ricordaNumeri([{ id: 'm8', seq: 8 }, { id: 'm5', seq: 5 }]);
    expect(messaggioDaBloccato('bob', 'm8', true)).toBe(true);  // scritto durante il blocco
    expect(messaggioDaBloccato('bob', 'm5', true)).toBe(false);
    expect(bloccatoAdesso('BOB')).toBe(false);
  });

  it('le copie di prima si aggiornano subito: le richieste di contatto di un bloccato non contano', async () => {
    await api.blockUser(BOB.id, 't', BOB);
    expect((await leggiDato('alice', 'specchio_bloccati')).dati).toEqual([{ id: 'id-bob', username: 'bob' }]);
    expect(await riceviBustaContatto('bob', { azione: 'richiesta' }, 't')).toBe(null);
  });

  it('i blocchi del server si importano una volta (anche quelli conclusi); poi il server non viene piu\' interpellato', async () => {
    periodiServer = [{ username: 'carla', dal_seq: 2, al_seq: 4, attivo: false }, { username: 'dario', dal_seq: 0, al_seq: null, attivo: true }];
    bloccatiServer = [{ id: 'id-dario', username: 'dario' }];
    expect(await api.getBlockedUsers('t')).toEqual([{ id: 'id-dario', username: 'dario' }]);
    expect((await api.getBlockPeriods('t')).map((p) => [p.username, p.dal_seq, p.al_seq, p.attivo]).sort())
      .toEqual([['carla', 2, 4, false], ['dario', 0, null, true]]);
    periodiServer = [{ username: 'zeno', dal_seq: 0, al_seq: null, attivo: true }];
    await api.getBlockedUsers('t');
    expect(alServer(/block-periods/)).toHaveLength(1);
  });

  it('server gia\' senza blocchi (410 dopo la migrazione): si segna importato e vale il dispositivo', async () => {
    globalThis.fetch.mockImplementation(async (url) => { chiamate.push(String(url)); return risposta({ detail: 'Gone' }, 410); });
    expect(await api.getBlockedUsers('t')).toEqual([]);
    await api.getBlockedUsers('t');
    expect(chiamate.filter((c) => c.includes('block'))).toHaveLength(1);
  });

  it('bloccare due volte, se stessi o senza nome: niente di nuovo', async () => {
    await bloccaSulDispositivo(BOB, 3);
    await bloccaSulDispositivo(BOB, 9);
    expect((await api.getBlockPeriods('t')).map((p) => p.dal_seq)).toEqual([3]);
    expect(await bloccaSulDispositivo({ username: 'alice' }, 1)).toBe(false);
    await expect(api.blockUser('id-x', 't', null)).rejects.toThrow('Utente non trovato');
    expect(await bloccatiSulDispositivo()).toEqual([{ id: 'id-bob', username: 'bob' }]);
  });

  it('id sconosciuto (chat creata dall\'app): si usa "nome:<utente>" e lo sblocco lo ritrova', async () => {
    await api.blockUser(null, 't', { username: 'eva' });
    expect(await api.getBlockedUsers('t')).toEqual([{ id: 'nome:eva', username: 'eva' }]);
    await api.unblockUser('nome:eva', 't');
    expect(await api.getBlockedUsers('t')).toEqual([]);
  });

  it('aziendali: come prima (server)', async () => {
    stato.azienda = 'w1';
    await api.blockUser(BOB.id, 't', BOB);
    expect(alServer(/POST \/users\/id-bob\/block/)).toHaveLength(1);
  });

  it('bloccatoAdesso: senza badare alle maiuscole', () => {
    impostaBloccati([{ username: 'Bob', dal_seq: 1, al_seq: null, attivo: true }]);
    expect(bloccatoAdesso('bob')).toBe(true);
    expect(bloccatoAdesso('carla')).toBe(false);
    expect(bloccatoAdesso('')).toBe(false);
  });

  it('collegamenti: i segnali di chiamata di un bloccato si scartano; Dashboard passa il nome', () => {
    const sc = readFileSync('src/utils/segnaliChiamata.js', 'utf8');
    expect(sc).toContain("if (bloccatoAdesso(chiama)) return scartato('bloccato');");
    const dash = readFileSync('src/pages/Dashboard.jsx', 'utf8');
    expect(dash).toContain('await apiService.blockUser(callTargetUser.id, authToken, callTargetUser);');
    expect(dash).toContain('await apiService.unblockUser(callTargetUser.id, authToken, callTargetUser);');
  });
});
