// tests/m6d2RichiesteContatto.test.js  [palacan-m6d2]
//
// Blocco M, fase M6d2: richieste di contatto e risposte in busta sigillata (utenti Free). Il server non riceve piu'
// richieste, risposte o notifiche; richieste e contatti nati cosi' vivono sul dispositivo (cifrati, nel backup).
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';

const buste = vi.hoisted(() => ({ mandate: [], esiti: [] }));
vi.mock('../src/utils/busteSigillate', () => ({
  inviaContattoSigillato: vi.fn(async (mittente, token, { destinatario, contenuto }) => {
    const esito = buste.esiti.length ? buste.esiti.shift() : true;
    if (esito) buste.mandate.push({ mittente, destinatario, ...contenuto });
    return esito;
  }),
  dimenticaBustaDi: vi.fn(),
  inviaInvitoSigillato: vi.fn(async () => true),
  impostaChiaveMittente: vi.fn(),
}));

import { _usaArchivio, leggiDato, salvaDato } from '../src/utils/cronologiaLocale';
import { impostaUtenteNomi, dimenticaNomi } from '../src/utils/nomiStanze';
import { impostaUtenteRecapito, dimenticaRecapito, chiaveRecapitoDi } from '../src/utils/recapito';
import { contattiLocali } from '../src/utils/rubricaLocale';
import { VOCE_RICHIESTE, ATTESE_BUSTA_MS, chiediContatto, riceviBustaContatto, accettataSeInviata } from '../src/utils/richiesteContatto';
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

const risposta = (dati, stato = 200) => new Response(JSON.stringify(dati), { status: stato, headers: { 'Content-Type': 'application/json' } });
const CHIAVE_BOB = 'b'.repeat(64);
const nomi = (elenco) => elenco.map((c) => c.username || c.sender_username || c.receiver_username).sort();

let chiamate;
let mia;
beforeAll(() => {
  if (!globalThis.crypto || !globalThis.crypto.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
});
beforeEach(async () => {
  _usaArchivio(archivioPerUtente());
  dimenticaNomi();
  dimenticaRecapito();
  await impostaUtenteNomi('alice');
  mia = await impostaUtenteRecapito('alice');
  buste.mandate = [];
  buste.esiti = [];
  chiamate = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opzioni = {}) => {
    const via = String(url).replace(/^https?:\/\/[^/]+/, '').split('?')[0];
    chiamate.push(`${opzioni.method || 'GET'} ${via}`);
    if (via.endsWith('/contacts/') || via.endsWith('/contacts/pending') || via.endsWith('/contacts/sent')) return risposta([]);
    return risposta({ ok: true });
  });
});
afterEach(() => vi.restoreAllMocks());

const alServer = (parola) => chiamate.filter((c) => c.includes(parola));

describe('M6d2 - richieste di contatto in busta sigillata', () => {
  it('richiesta: parte in busta con la nostra chiave di recapito, il server non la riceve; resta tra le inviate', async () => {
    const esito = await api.sendContactRequest('bob', 't');
    expect(esito).toEqual({ message: 'Richiesta inviata' });
    expect(buste.mandate).toEqual([{ mittente: 'alice', destinatario: 'bob', azione: 'richiesta', recapito: mia }]);
    expect(alServer('/contacts/request')).toEqual([]);
    expect(nomi(await api.getSentContactRequests('t'))).toEqual(['bob']);
    await expect(api.sendContactRequest('bob', 't')).rejects.toThrow('Richiesta già inviata');
    expect(VOCI_DATI_PERSONALI).toContain(VOCE_RICHIESTE);
    expect(Object.keys(await leggiDato('alice', VOCE_RICHIESTE))).toEqual(['bob']);
  });

  it('[palacan-m6d2b] chiave di recapito nella busta solo dopo averne pubblicato l\'impronta (CI #165: risposte anonime perse)', async () => {
    let impronteFallite = 1;
    globalThis.fetch.mockImplementation(async (url, opzioni = {}) => {
      const via = String(url).replace(/^https?:\/\/[^/]+/, '').split('?')[0];
      chiamate.push(`${opzioni.method || 'GET'} ${via}`);
      if (via.endsWith('/recapito/impronta') && impronteFallite > 0) { impronteFallite -= 1; return risposta({ detail: 'no' }, 500); }
      return risposta([]);
    });
    await api.sendContactRequest('bob', 't');
    expect(buste.mandate[0]).toMatchObject({ azione: 'richiesta', recapito: null });  // impronta non pubblicata: niente chiave
    await api.sendContactRequest('carla', 't');
    expect(buste.mandate[1]).toMatchObject({ azione: 'richiesta', recapito: mia });  // pubblicata al secondo giro
    expect(alServer('PUT /recapito/impronta')).toHaveLength(2);
  });

  it('richiesta ricevuta: compare tra quelle in attesa (stessa forma del server), si impara la chiave di recapito', async () => {
    const evento = await riceviBustaContatto('bob', { azione: 'richiesta', recapito: CHIAVE_BOB, via_invito: true }, 't');
    expect(evento).toEqual({ type: 'friend_request', from_username: 'bob', status: 'pending', via_invito: true });
    const inAttesa = await api.getIncomingContactRequests('t');
    expect(inAttesa).toHaveLength(1);
    expect(inAttesa[0]).toMatchObject({ sender_username: 'bob', fromUsername: 'bob', via_invito: true, status: 'pending' });
    expect(String(inAttesa[0].id)).toMatch(/^locale-/);
    expect(chiaveRecapitoDi('bob')).toBe(CHIAVE_BOB);
    expect(await riceviBustaContatto('bob', { azione: 'richiesta' }, 't')).toBe(null);  // la stessa, di nuovo
  });

  it('accettare: contatto sul dispositivo, risposta in busta, niente al server; getContacts lo mostra', async () => {
    await riceviBustaContatto('bob', { azione: 'richiesta', recapito: CHIAVE_BOB }, 't');
    await api.acceptContactRequest('bob', 't');
    expect(buste.mandate.map((b) => b.azione)).toEqual(['accettata']);
    expect(buste.mandate[0].recapito).toBe(mia);
    expect(alServer('/contacts/accept')).toEqual([]);
    expect(nomi(await api.getContacts('t'))).toEqual(['bob']);
    expect(await api.getIncomingContactRequests('t')).toEqual([]);
  });

  it('rifiutare: risposta in busta, niente al server, sparisce dalle richieste', async () => {
    await riceviBustaContatto('bob', { azione: 'richiesta' }, 't');
    await api.rejectContactRequest('bob', 't');
    await vi.waitFor(() => expect(buste.mandate.map((b) => b.azione)).toEqual(['rifiutata']));
    expect(alServer('/contacts/reject')).toEqual([]);
    expect(await api.getIncomingContactRequests('t')).toEqual([]);
    expect(nomi(await api.getContacts('t'))).toEqual([]);
  });

  it('"accettata" vale solo se avevamo chiesto noi: nessuno si aggiunge da solo alla rubrica', async () => {
    expect(await riceviBustaContatto('mallory', { azione: 'accettata' }, 't')).toBe(null);
    expect(await contattiLocali()).toEqual([]);
    await api.sendContactRequest('bob', 't');
    expect(await riceviBustaContatto('bob', { azione: 'accettata', recapito: CHIAVE_BOB }, 't'))
      .toEqual({ type: 'friend_request_response', from_username: 'bob', status: 'accepted' });
    expect(nomi(await contattiLocali())).toEqual(['bob']);
    expect(await riceviBustaContatto('bob', { azione: 'accettata' }, 't')).toBe(null);  // una volta sola
  });

  it('"rifiutata" chiude la nostra richiesta; poi si puo\' richiedere', async () => {
    await api.sendContactRequest('bob', 't');
    expect(await riceviBustaContatto('bob', { azione: 'rifiutata' }, 't'))
      .toEqual({ type: 'friend_request_response', from_username: 'bob', status: 'rejected' });
    expect(nomi(await contattiLocali())).toEqual([]);
    await api.sendContactRequest('bob', 't');
    expect(buste.mandate.map((b) => b.azione)).toEqual(['richiesta', 'richiesta']);
  });

  it('richiesta reciproca: chiedere a chi ci aveva gia\' chiesto crea subito il contatto', async () => {
    await riceviBustaContatto('carla', { azione: 'richiesta' }, 't');
    const esito = await api.sendContactRequest('carla', 't');
    expect(esito.contatto_creato).toBe(true);
    expect(buste.mandate.map((b) => b.azione)).toEqual(['accettata']);
    expect(nomi(await contattiLocali())).toEqual(['carla']);
  });

  it('richieste incrociate (le due buste si incrociano): contatto da entrambe le parti, la chat la crea il nome minore', async () => {
    const creaChat = vi.fn(async () => null);
    await api.sendContactRequest('bob', 't');
    expect(await riceviBustaContatto('bob', { azione: 'richiesta' }, 't', { creaChat }))
      .toEqual({ type: 'friend_request_response', from_username: 'bob', status: 'accepted' });
    await vi.waitFor(() => expect(creaChat).toHaveBeenCalledWith('bob', 't'));  // 'alice' < 'bob'
    await vi.waitFor(() => expect(buste.mandate.map((b) => b.azione)).toEqual(['richiesta', 'accettata']));
    expect(nomi(await contattiLocali())).toEqual(['bob']);
    await api.sendContactRequest('aaron', 't');
    await riceviBustaContatto('aaron', { azione: 'richiesta' }, 't', { creaChat });
    expect(creaChat).toHaveBeenCalledTimes(1);  // 'alice' > 'aaron': la crea lui
  });

  it('gia\' contatti: una nuova richiesta riceve subito "accettata"; chiedere di nuovo da qui da\' errore', async () => {
    await riceviBustaContatto('bob', { azione: 'richiesta' }, 't');
    await api.acceptContactRequest('bob', 't');
    buste.mandate = [];
    expect(await riceviBustaContatto('bob', { azione: 'richiesta' }, 't')).toBe(null);
    await vi.waitFor(() => expect(buste.mandate.map((b) => b.azione)).toEqual(['accettata']));
    await expect(api.sendContactRequest('bob', 't')).rejects.toThrow('Siete già contatti');
  });

  it('bloccati: le loro buste non contano e non si puo\' chiedere loro il contatto', async () => {
    await salvaDato('alice', 'specchio_bloccati', { aggiornato: 'x', dati: [{ id: 'u9', username: 'Bob' }] });
    expect(await riceviBustaContatto('bob', { azione: 'richiesta', recapito: CHIAVE_BOB }, 't')).toBe(null);
    expect(chiaveRecapitoDi('bob')).toBe(null);
    await expect(api.sendContactRequest('bob', 't')).rejects.toThrow('Utente non trovato');
    expect(buste.mandate).toEqual([]);
  });

  it('se stessi, nomi vuoti, azioni sconosciute: niente', async () => {
    await expect(api.sendContactRequest('alice', 't')).rejects.toThrow('Non puoi aggiungerti da solo');
    expect(await riceviBustaContatto('', { azione: 'richiesta' }, 't')).toBe(null);
    expect(await riceviBustaContatto('alice', { azione: 'richiesta' }, 't')).toBe(null);
    expect(await riceviBustaContatto('bob', { azione: 'elimina' }, 't')).toBe(null);
    expect(await riceviBustaContatto('bob', null, 't')).toBe(null);
    expect(await api.getIncomingContactRequests('t')).toEqual([]);
  });

  it('busta del destinatario non ancora firmata: si riprova (1, 2, 4, 8 s); se non c\'e\' mai, "Utente non trovato"', async () => {
    const attese = [];
    const dimentica = vi.fn();
    buste.esiti = [false, false, true];
    const invia = (await import('../src/utils/busteSigillate')).inviaContattoSigillato;
    await chiediContatto('bob', 't', { invia, dimentica, attendi: async (ms) => { attese.push(ms); } });
    expect(attese).toEqual(ATTESE_BUSTA_MS.slice(0, 2));
    expect(dimentica).toHaveBeenCalledTimes(2);
    buste.esiti = [false, false, false, false, false];
    await expect(chiediContatto('dario', 't', { invia, dimentica, attendi: async () => {} })).rejects.toThrow('Utente non trovato');
    expect(nomi(await api.getSentContactRequests('t'))).toEqual(['bob']);
  });

  it('togliere un contatto nato in busta: solo dal dispositivo (il server non lo conosce)', async () => {
    await riceviBustaContatto('bob', { azione: 'richiesta' }, 't');
    await api.acceptContactRequest('bob', 't');
    await api.removeContact('bob', 't');
    expect(alServer('/contacts/remove')).toEqual([]);
    expect(nomi(await api.getContacts('t'))).toEqual([]);
  });

  it('invito a una chat diretta da chi avevamo chiesto: vale come "accettata" (la risposta puo\' arrivare dopo)', async () => {
    expect(await accettataSeInviata('bob')).toBe(false);
    await api.sendContactRequest('bob', 't');
    expect(await accettataSeInviata('bob')).toBe(true);
    expect(nomi(await contattiLocali())).toEqual(['bob']);
    expect(await riceviBustaContatto('bob', { azione: 'accettata' }, 't')).toBe(null);
  });

  it('[palacan-m6d3] richieste dei Free: solo quelle in busta, il server non viene interpellato', async () => {
    globalThis.fetch.mockImplementation(async (url) => (String(url).includes('/contacts/pending')
      ? risposta([{ id: 'r1', sender_username: 'zeno', created_at: null }]) : risposta([])));
    await riceviBustaContatto('bob', { azione: 'richiesta' }, 't');
    chiamate = [];
    expect(nomi(await api.getIncomingContactRequests('t'))).toEqual(['bob']);
    expect(alServer('/contacts/')).toEqual([]);
  });

  it('collegamenti: App apre la busta di contatto, busteSigillate la sigilla, chatDirette accetta da chi avevamo chiesto', () => {
    const app = readFileSync('src/App.jsx', 'utf8');
    expect(app).toContain("if ((data.event_type || data.eventType) === 'palacan.contatto') {");
    expect(app).toContain('if (eventoContatto) setContactLiveEvent({ ...eventoContatto, _receivedAt: Date.now() });');
    const bs = readFileSync('src/utils/busteSigillate.js', 'utf8');
    expect(bs).toContain("TIPI_SIGILLATI.add('palacan.contatto');");
    expect(bs).toContain("event_type: 'palacan.contatto',");
    expect(readFileSync('src/utils/chatDirette.js', 'utf8')).toContain('(dip.inAttesa || accettataSeInviata)(da)');
  });
});
