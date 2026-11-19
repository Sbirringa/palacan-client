// tests/m6a5bChatConGettone.test.js  [palacan-m6a5b]
//
// Blocco M, fase M6a5b: l'app delle chat private usa il gettone di stanza al posto delle iscrizioni sul server.
// Elenco dal dispositivo (+ scheda), non letti con il gettone, letto e "nascondi per me" solo sul dispositivo, timer ed
// "elimina per tutti" con il gettone, membri dallo stato firmato quando il server non li dice, chiamate con il gettone.
// Le chat aziendali come prima.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { webcrypto } from 'node:crypto';

const finti = vi.hoisted(() => ({ conosciuto: null, letto: null }));
vi.mock('../src/utils/statoGruppo', async (originale) => ({
  ...(await originale()),
  statoConosciuto: () => finti.conosciuto,
  leggiStatoGruppo: async () => finti.letto,
}));

import { _usaArchivio } from '../src/utils/cronologiaLocale';
import { impostaUtenteNomi, dimenticaNomi } from '../src/utils/nomiStanze';
import { privataNota, voceElenco, dimenticaElenco, nascostiDi } from '../src/utils/elencoStanze';
import {
  impostaUtenteSegreti, dimenticaSegreti, registraStanzaSegreto, imparaSegretoStanza, verificatoreDa, gettoneDa,
  nuovoSegretoStanza, segretoConfermato,
} from '../src/utils/segretiStanze';
import * as api from '../src/apiService';

function archivioPerUtente() {
  const utenti = new Map();
  return (u) => {
    if (!utenti.has(u)) utenti.set(u, { stanze: new Map(), chiavi: new Map() });
    const d = utenti.get(u);
    return { leggi: async (s, k) => d[s].get(k), scrivi: async (s, k, v) => { d[s].set(k, v); }, cancella: async () => true };
  };
}

const aspetta = () => new Promise((ok) => setTimeout(ok, 20));
const risposta = (dati, stato = 200) => new Response(JSON.stringify(dati), { status: stato, headers: { 'Content-Type': 'application/json' } });
const ID = '55555555-5555-5555-5555-555555555555';
const AZ = '66666666-6666-6666-6666-666666666666';
const AZIENDALE = { id: AZ, name: 'Reparto', room_kind: 'department', is_corporate: true, workspace_id: 'w1', ultimo_numero: 3 };
const PRIVATA = { id: ID, name: '', room_kind: 'direct', is_corporate: false, workspace_id: null, ultimo_numero: 7, unread_count: 4 };

let chiamate;
let server; // percorso -> risposta (funzione o dati)
let gettone;

function chiamata(percorso) {
  return chiamate.filter((c) => c.percorso.startsWith(percorso));
}

beforeAll(() => {
  if (!globalThis.crypto || !globalThis.crypto.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
});

beforeEach(async () => {
  _usaArchivio(archivioPerUtente());
  dimenticaElenco();
  dimenticaNomi();
  dimenticaSegreti();
  await impostaUtenteNomi('alice');
  await impostaUtenteSegreti('alice');
  finti.conosciuto = null;
  finti.letto = null;
  chiamate = [];
  server = { 'GET /rooms/': [PRIVATA, AZIENDALE] };
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opzioni = {}) => {
    const percorso = String(url).replace(/^https?:\/\/[^/]+/, '');
    const metodo = opzioni.method || 'GET';
    chiamate.push({ percorso: `${metodo} ${percorso}`, intestazioni: opzioni.headers || {}, corpo: opzioni.body ? JSON.parse(opzioni.body) : null });
    const chiave = Object.keys(server).find((k) => `${metodo} ${percorso}` === k || `${metodo} ${percorso.split('?')[0]}` === k);
    const r = chiave ? server[chiave] : { ok: true };
    return typeof r === 'function' ? r(percorso, opzioni) : risposta(r);
  });
  // la chat privata e' nota al dispositivo e il suo segreto e' confermato
  const segreto = nuovoSegretoStanza();
  registraStanzaSegreto(ID, { is_corporate: false, verificatore_accesso: await verificatoreDa(segreto) });
  await imparaSegretoStanza(ID, segreto);
  await aspetta();
  expect(segretoConfermato(ID)).toBe(segreto);
  gettone = await gettoneDa(segreto);
  await api.getRooms('t');
  expect(await privataNota(ID)).toBe(true);
  chiamate = [];
});
afterEach(() => vi.restoreAllMocks());

const conGettoneSenzaAccesso = (c) => c.intestazioni['X-Palacan-Room-Token'] === gettone && !c.intestazioni.Authorization;

describe('M6a5b - chat private con il gettone di stanza', () => {
  it('elenco: la chat privata che il server non elenca arriva dalla scheda, con il gettone e senza accesso', async () => {
    server['GET /rooms/'] = [AZIENDALE];
    server[`GET /rooms/${ID}/scheda`] = { id: ID, room_kind: 'direct', is_private: true, is_corporate: false, workspace_id: null, ultimo_numero: 9, auto_delete_after_minutes: 60 };
    finti.letto = { versione: 2, membri: ['alice', 'bob'], creatore: 'alice', ingressi: { alice: 1, bob: 1 } };
    const stanze = await api.getRooms('t');
    const p = stanze.find((s) => s.id === ID);
    expect(p).toBeTruthy();
    expect(p.participant_usernames).toEqual(['bob']);  // [palacan-m6a5d2b1] chat diretta: solo gli altri, come faceva il server
    expect(p.auto_delete_after_minutes).toBe(60);
    expect(chiamata(`GET /rooms/${ID}/scheda`).every(conGettoneSenzaAccesso)).toBe(true);
    expect(stanze.find((s) => s.id === AZ)).toBeTruthy();
  });

  it('elenco: stato firmato in cui non ci sei piu\' (uscito da un altro dispositivo) -> la chat esce dall\'elenco', async () => {
    server['GET /rooms/'] = [AZIENDALE];
    server[`GET /rooms/${ID}/scheda`] = { id: ID, room_kind: 'direct', ultimo_numero: 9 };
    // [palacan-m6a5d2a] prima il dispositivo ci vede nello stato, poi non ci siamo piu'
    finti.letto = { versione: 2, membri: ['alice', 'bob'], creatore: 'bob', ingressi: { alice: 1, bob: 1 } };
    expect((await api.getRooms('t')).find((s) => s.id === ID)).toBeTruthy();
    finti.letto = { versione: 3, membri: ['bob'], creatore: 'bob', ingressi: { bob: 1 } };
    const stanze = await api.getRooms('t');
    expect(stanze.find((s) => s.id === ID)).toBeFalsy();
    expect(await privataNota(ID)).toBe(false);
  });

  it('elenco: appena accettato un invito (mai visti nello stato): la chat resta in attesa di chi ci aggiunge', async () => {  // [palacan-m6a5d2a]
    server['GET /rooms/'] = [AZIENDALE];
    server[`GET /rooms/${ID}/scheda`] = { id: ID, room_kind: 'consumer', ultimo_numero: 0 };
    finti.letto = { versione: 1, membri: ['bob'], creatore: 'bob', ingressi: { bob: 1 } };
    expect((await api.getRooms('t')).find((s) => s.id === ID)).toBeTruthy();
    expect(await privataNota(ID)).toBe(true);
  });

  it('elenco: gettone rifiutato (segreto cambiato) -> la chat non compare, l\'elenco non si rompe', async () => {
    server['GET /rooms/'] = [AZIENDALE];
    server[`GET /rooms/${ID}/scheda`] = () => risposta({ detail: 'no' }, 403);
    const stanze = await api.getRooms('t');
    expect(stanze.map((s) => s.id)).toEqual([AZ]);
  });

  it('segna come letto: solo sul dispositivo (fino al numero della scheda), niente al server con l\'accesso', async () => {
    server[`GET /rooms/${ID}/scheda`] = { id: ID, ultimo_numero: 12 };
    await api.markRoomRead(ID, 't');
    expect(chiamata(`POST /rooms/${ID}/read`)).toEqual([]);
    expect(chiamata(`GET /rooms/${ID}/scheda`).every(conGettoneSenzaAccesso)).toBe(true);
    expect(voceElenco(ID).letto).toBe(12);
    // aziendale: come prima
    await api.markRoomRead(AZ, 't');
    expect(chiamata(`POST /rooms/${AZ}/read`).length).toBe(1);
  });

  it('non letti: contati dal server con il gettone dopo il "letto fino a" del dispositivo', async () => {
    server[`GET /rooms/${ID}/scheda`] = { id: ID, ultimo_numero: 7 };
    await api.markRoomRead(ID, 't');
    chiamate = [];
    server['GET /rooms/'] = [{ ...PRIVATA, ultimo_numero: 10, unread_count: 99 }, AZIENDALE];
    server[`GET /rooms/${ID}/non-letti`] = { non_letti: 2 };
    const p = (await api.getRooms('t')).find((s) => s.id === ID);
    expect(p.unread_count).toBe(2);
    const c = chiamata(`GET /rooms/${ID}/non-letti`);
    expect(c.length).toBe(1);
    expect(c[0].percorso).toContain('dopo=7');
    expect(conGettoneSenzaAccesso(c[0])).toBe(true);
    // niente di nuovo dopo il letto: zero senza chiedere
    chiamate = [];
    server['GET /rooms/'] = [{ ...PRIVATA, ultimo_numero: 7, unread_count: 99 }, AZIENDALE];
    expect((await api.getRooms('t')).find((s) => s.id === ID).unread_count).toBe(0);
    expect(chiamata(`GET /rooms/${ID}/non-letti`)).toEqual([]);
  });

  it('timer: con il gettone (PUT /timer); chat aziendale: come prima', async () => {
    const r = await api.setAutoDeleteTimer(ID, 30, 't');
    const c = chiamata(`PUT /rooms/${ID}/timer`);
    expect(c.length).toBe(1);
    expect(conGettoneSenzaAccesso(c[0])).toBe(true);
    expect(c[0].corpo).toEqual({ minutes: 30 });
    expect(r).toBeTruthy();
    await api.setAutoDeleteTimer(ID, 0, 't');
    expect(chiamata(`PUT /rooms/${ID}/timer`)[1].corpo).toEqual({ minutes: null });
    await api.setAutoDeleteTimer(AZ, 30, 't');
    expect(chiamata(`PATCH /rooms/${AZ}/auto-delete`).length).toBe(1);
  });

  it('elimina per tutti: gettone + segreto di cancellazione, senza accesso; senza segreto: come prima', async () => {
    await api.deleteMessage(ID, 'm1', 't', 'segreto-cancellazione');
    const c = chiamata(`DELETE /rooms/${ID}/messaggi/m1`);
    expect(c.length).toBe(1);
    expect(conGettoneSenzaAccesso(c[0])).toBe(true);
    expect(c[0].intestazioni['X-Palacan-Delete-Token']).toBe('segreto-cancellazione');
    await api.deleteMessage(ID, 'm2', 't');
    expect(chiamata(`DELETE /rooms/${ID}/messages/m2`).length).toBe(1);
  });

  it('nascondi per me: solo sul dispositivo, e la cronologia non lo mostra piu\'', async () => {
    await api.hideMessageForMe(ID, 'm1', 't');
    expect(chiamate).toEqual([]);
    expect(nascostiDi(ID).has('m1')).toBe(true);
    server[`GET /rooms/${ID}/storia`] = [{ id: 'm1', seq: 1 }, { id: 'm2', seq: 2 }];
    const messaggi = await api.getRoomMessages(ID, 't');
    expect(messaggi.map((m) => m.id)).toEqual(['m2']);
    // aziendale: al server come prima
    await api.hideMessageForMe(AZ, 'x1', 't');
    expect(chiamata(`POST /rooms/${AZ}/messages/x1/hide`).length).toBe(1);
  });

  it('membri: il server non li dice -> dallo stato firmato, id e dispositivi chiesti per nome senza la chat', async () => {
    server[`GET /rooms/${ID}/participants`] = () => risposta({ detail: 'no' }, 403);
    server['POST /keys/dispositivi-attivi'] = { dispositivi: ['d1', 'd2'], utenti: [{ id: 'u-a', username: 'alice' }, { id: 'u-b', username: 'bob' }] };
    finti.conosciuto = { versione: 4, membri: ['alice', 'bob'], creatore: 'alice', ingressi: { alice: 1, bob: 3 } };
    const membri = await api.getRoomUsers(ID, 't');
    expect(membri.map((u) => [u.username, u.id])).toEqual([['alice', 'u-a'], ['bob', 'u-b']]);
    expect(membri.dispositivi).toEqual(['d1', 'd2']);
    expect(membri.creatore).toBe('alice');
    expect(membri.membershipVersion).toBeGreaterThan(1_000_000_000);
    const d = chiamata('POST /keys/dispositivi-attivi');
    expect(d[0].corpo).toEqual({ utenti: ['alice', 'bob'], con_id: true });
    expect(JSON.stringify(d[0].corpo)).not.toContain(ID);
  });

  it('membri: stato in cui non ci sei, o chat aziendale -> l\'errore del server resta', async () => {
    server[`GET /rooms/${ID}/participants`] = () => risposta({ detail: 'no' }, 403);
    finti.conosciuto = { versione: 4, membri: ['bob'], creatore: 'bob', ingressi: { bob: 1 } };
    await expect(api.getRoomUsers(ID, 't')).rejects.toMatchObject({ status: 403 });
    server[`GET /rooms/${AZ}/participants`] = () => risposta({ detail: 'no' }, 403);
    await expect(api.getRoomUsers(AZ, 't')).rejects.toMatchObject({ status: 403 });
  });

  it('chiamate: il segnale di una chat privata porta il gettone; aziendale no', async () => {
    server['POST /calls/segnale'] = () => risposta({ delivered: true });  // [palacan-m6c]
    await api.signalCall(ID, 'u-b', 'offer', { x: 1 }, 't');
    const c = chiamata('POST /calls/segnale');  // [palacan-m6c] chat privata: senza token, con il gettone
    expect(c[0].intestazioni['X-Palacan-Room-Token']).toBe(gettone);
    expect(c[0].intestazioni.Authorization).toBeUndefined();
    await api.signalCall(AZ, 'u-b', 'offer', null, 't');
    expect(chiamata('POST /calls/signal')[0].intestazioni['X-Palacan-Room-Token']).toBeUndefined();
  });

  it('uscita: chat privata sconosciuta al server -> si esce lo stesso; aziendale: l\'errore resta', async () => {
    server[`POST /rooms/${ID}/leave`] = () => risposta({ detail: 'no' }, 404);
    await api.leaveRoom(ID, 't');
    expect(await privataNota(ID)).toBe(false);
    server[`POST /rooms/${AZ}/leave`] = () => risposta({ detail: 'no' }, 404);
    await expect(api.leaveRoom(AZ, 't')).rejects.toMatchObject({ status: 404 });
  });

  it('chat privata senza segreto confermato: tutto come prima (con l\'accesso)', async () => {
    dimenticaSegreti();
    _usaArchivio(archivioPerUtente());  // dispositivo senza segreti salvati
    await impostaUtenteSegreti('alice');
    expect(segretoConfermato(ID)).toBe(null);
    await api.setAutoDeleteTimer(ID, 30, 't');
    expect(chiamata(`PATCH /rooms/${ID}/auto-delete`).length).toBe(1);
    expect(chiamata(`PUT /rooms/${ID}/timer`)).toEqual([]);
  });
});
