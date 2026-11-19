// tests/m6d3RubricaSoloLocale.test.js  [palacan-m6d3]
//
// Blocco M, fase M6d3 (frontend): per gli utenti Free la rubrica e le richieste sono solo sul dispositivo (dal server la
// rubrica si importa una volta), e il link d'invito porta la chiave di recapito di chi invita dopo il #: chi lo usa manda la
// richiesta in busta anonima. Il server controlla solo il link.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';

const buste = vi.hoisted(() => ({ mandate: [] }));
vi.mock('../src/utils/busteSigillate', () => ({
  inviaContattoSigillato: vi.fn(async (mittente, token, { destinatario, contenuto }) => {
    buste.mandate.push({ destinatario, ...contenuto });
    return true;
  }),
  dimenticaBustaDi: vi.fn(),
  inviaInvitoSigillato: vi.fn(async () => true),
  impostaChiaveMittente: vi.fn(),
}));

import { _usaArchivio } from '../src/utils/cronologiaLocale';
import { impostaUtenteNomi, dimenticaNomi } from '../src/utils/nomiStanze';
import { impostaUtenteRecapito, dimenticaRecapito, chiaveRecapitoDi } from '../src/utils/recapito';
import { contattiLocali, aggiungiContatto, togliContatto } from '../src/utils/rubricaLocale';
import { riceviBustaContatto, recapitoPerLink } from '../src/utils/richiesteContatto';
import { linkConRecapito, ricordaRecapitoDalLink, prendiRecapitoInvitoPendente, nomeDalLink, prendiNomeInvitoPendente } from '../src/utils/linkInvito';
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

const risposta = (dati, stato = 200) => new Response(JSON.stringify(dati), { status: stato, headers: { 'Content-Type': 'application/json' } });
const CHIAVE_ANNA = 'a1'.repeat(32);
const nomi = (elenco) => elenco.map((c) => c.username || c.sender_username).sort();

let chiamate;
let rubricaServer;
let esitoRiscatto;
let mia;
beforeAll(() => {
  if (!globalThis.crypto || !globalThis.crypto.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
});
beforeEach(async () => {
  _usaArchivio(archivioPerUtente());
  dimenticaNomi();
  dimenticaRecapito();
  try { window.localStorage.clear(); } catch (_) { /* niente */ }
  await impostaUtenteNomi('alice');
  mia = await impostaUtenteRecapito('alice');
  buste.mandate = [];
  chiamate = [];
  rubricaServer = [{ id: 'b0b', username: 'bob' }, { id: 'ca7', username: 'carla' }];
  esitoRiscatto = { esito: 'richiesta_da_inviare', inviter_username: 'anna', room: null };
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opzioni = {}) => {
    const via = String(url).replace(/^https?:\/\/[^/]+/, '').split('?')[0];
    chiamate.push(`${opzioni.method || 'GET'} ${via}`);
    if (via.endsWith('/contacts/')) return risposta(rubricaServer);
    if (via.endsWith('/redeem')) return risposta(esitoRiscatto);
    return risposta({ ok: true });
  });
});
afterEach(() => vi.restoreAllMocks());

const alServer = (parola) => chiamate.filter((c) => c.includes(parola));

describe('M6d3 - rubrica e richieste dei Free solo sul dispositivo', () => {
  it('getContacts: la rubrica del server si importa una volta sola, poi il server non viene piu\' interpellato', async () => {
    expect(nomi(await api.getContacts('t'))).toEqual(['bob', 'carla']);
    rubricaServer = [{ id: 'z', username: 'zeno' }];
    expect(nomi(await api.getContacts('t'))).toEqual(['bob', 'carla']);
    expect(alServer('/contacts/')).toHaveLength(1);
  });

  it('un contatto tolto non ricompare importando, e togliere non va al server', async () => {
    await togliContatto('bob');
    await aggiungiContatto({ username: 'dario' }, 'locale');
    expect(nomi(await api.getContacts('t'))).toEqual(['carla', 'dario']);
    await api.removeContact('carla', 't');
    expect(alServer('/contacts/remove')).toEqual([]);
    expect(nomi(await api.getContacts('t'))).toEqual(['dario']);
  });

  it('server gia\' senza rubrica (410 dopo la migrazione): si segna importata e vale il dispositivo', async () => {
    globalThis.fetch.mockImplementation(async (url) => { chiamate.push(String(url)); return risposta({ detail: 'Gone' }, 410); });
    expect(await api.getContacts('t')).toEqual([]);
    await api.getContacts('t');
    expect(chiamate).toHaveLength(1);
  });

  it('richieste, accetta e rifiuta: mai al server', async () => {
    await riceviBustaContatto('bob', { azione: 'richiesta' }, 't');
    expect(nomi(await api.getIncomingContactRequests('t'))).toEqual(['bob']);
    expect(await api.getSentContactRequests('t')).toEqual([]);
    await expect(api.acceptContactRequest('zeno', 't')).rejects.toThrow('Richiesta non trovata');
    expect(await api.rejectContactRequest('zeno', 't')).toEqual({ message: 'Richiesta rifiutata' });
    expect(chiamate.filter((c) => /\/contacts\/(pending|sent|accept|reject)/.test(c))).toEqual([]);
  });
});

describe('M6d3 - link d\'invito con la chiave di recapito dopo il #', () => {
  it('il link porta la chiave (dopo il nome, sempre nel frammento), solo se valida', () => {
    expect(linkConRecapito('https://x/i/abc', CHIAVE_ANNA)).toBe(`https://x/i/abc#r=${CHIAVE_ANNA}`);
    expect(linkConRecapito('https://x/i/abc#n=Festa', CHIAVE_ANNA)).toBe(`https://x/i/abc#n=Festa&r=${CHIAVE_ANNA}`);
    expect(linkConRecapito('https://x/i/abc', 'non-valida')).toBe('https://x/i/abc');
    expect(linkConRecapito('https://x/i/abc', null)).toBe('https://x/i/abc');
  });

  it('la pagina d\'arrivo ricorda la chiave (anche leggendo il nome), il riscatto la prende una volta', () => {
    expect(nomeDalLink(`#n=Festa&r=${CHIAVE_ANNA.toUpperCase()}`)).toBe('Festa');
    expect(prendiNomeInvitoPendente()).toBe('Festa');
    expect(prendiRecapitoInvitoPendente()).toBe(CHIAVE_ANNA);
    expect(prendiRecapitoInvitoPendente()).toBe(null);
    expect(ricordaRecapitoDalLink('#r=123')).toBe(null);
    expect(ricordaRecapitoDalLink(`#r=${CHIAVE_ANNA}`)).toBe(CHIAVE_ANNA);
  });

  it('riscatto: il server controlla solo il link; la richiesta parte in busta "via invito", anonima con la chiave del link', async () => {
    ricordaRecapitoDalLink(`#r=${CHIAVE_ANNA}`);
    const esito = await api.redeemInviteLink('TOKEN123', null, 'jwt');
    expect(esito).toEqual({ esito: 'richiesta_inviata', inviterUsername: 'anna', room: null });
    expect(buste.mandate).toEqual([{ destinatario: 'anna', azione: 'richiesta', recapito: mia, via_invito: true }]);
    expect(chiaveRecapitoDi('anna')).toBe(CHIAVE_ANNA);
    const inviate = await api.getSentContactRequests('t');
    expect(inviate.map((r) => r.receiver_username)).toEqual(['anna']);
    // lo stesso link di nuovo: la richiesta c'e' gia', nessun errore
    expect((await api.redeemInviteLink('TOKEN123', null, 'jwt')).esito).toBe('richiesta_inviata');
  });

  it('riscatto da chi aveva gia\' chiesto a noi: contatto subito; da un contatto: gia\' contatti', async () => {
    await riceviBustaContatto('anna', { azione: 'richiesta' }, 't');
    expect((await api.redeemInviteLink('T1', null, 'jwt')).esito).toBe('contatto_creato');
    expect(nomi(await contattiLocali())).toEqual(['anna']);
    expect((await api.redeemInviteLink('T2', null, 'jwt')).esito).toBe('gia_contatti');
  });

  it('esiti di prima (server non ancora aggiornato) restano come erano', async () => {
    esitoRiscatto = { esito: 'richiesta_inviata', inviter_username: 'anna', room: null };
    expect(await api.redeemInviteLink('T', null, 'jwt')).toEqual({ esito: 'richiesta_inviata', inviterUsername: 'anna', room: null });
    expect(buste.mandate).toEqual([]);
  });

  it('chiave per il link: solo dopo averne pubblicato l\'impronta', async () => {
    globalThis.fetch.mockImplementation(async () => risposta({ detail: 'no' }, 500));
    expect(await recapitoPerLink('t')).toBe(null);
    globalThis.fetch.mockImplementation(async () => risposta({ ok: true }));
    expect(await recapitoPerLink('t')).toBe(mia);
  });

  it('collegamenti: App mette la chiave nel link e la ricorda all\'arrivo; la pagina legge il frammento', () => {
    const app = readFileSync('src/App.jsx', 'utf8');
    expect(app).toContain('await recapitoPerLink(authTokenRef.current).catch(() => null),');
    expect(app).toContain('ricordaRecapitoDalLink();  // [palacan-m6d3]');
    expect(readFileSync('src/components/InviteLandingPage.jsx', 'utf8')).toContain('nomeDalLink()');
  });
});
