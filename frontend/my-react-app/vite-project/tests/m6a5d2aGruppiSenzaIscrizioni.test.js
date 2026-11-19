// tests/m6a5d2aGruppiSenzaIscrizioni.test.js  [palacan-m6a5d2a]
//
// Blocco M, fase M6a5d2a: i gruppi privati NUOVI nascono senza iscrizioni sul server (solo il verificatore), gli
// inviti viaggiano solo in busta e si accettano sul dispositivo; la lista degli inviti mostra anche quelli in busta.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';

const finti = vi.hoisted(() => ({ buste: [] }));
vi.mock('../src/utils/busteSigillate', async (originale) => ({
  ...(await originale()),
  inviaInvitoSigillato: async (...a) => { finti.buste.push(a); return true; },
}));

import { _usaArchivio } from '../src/utils/cronologiaLocale';
import { impostaUtenteNomi, dimenticaNomi, nomeLocale } from '../src/utils/nomiStanze';
import { privataNota, senzaIscrizioni, dimenticaElenco, voceElenco } from '../src/utils/elencoStanze';
import {
  impostaUtenteSegreti, dimenticaSegreti, segretoConfermato, verificatoreDa, gettoneDa, nuovoSegretoStanza,
} from '../src/utils/segretiStanze';
import { registraInvitoPrivato, dimenticaInvitiPrivati, invitoPrivato, invitoMandato, dimenticaInvitiMandati } from '../src/utils/invitiPrivati';
import { creaGruppoSenzaIscrizioni } from '../src/utils/gruppiSenzaIscrizioni';
import { invitaConNome } from '../src/utils/nomiInviti';
import * as api from '../src/apiService';

const STANZA = '99999999-9999-4999-8999-999999999999';
const aspetta = () => new Promise((ok) => setTimeout(ok, 30));
const risposta = (dati, stato = 200) => new Response(JSON.stringify(dati), { status: stato, headers: { 'Content-Type': 'application/json' } });

function archivioPerUtente() {
  const utenti = new Map();
  return (u) => {
    if (!utenti.has(u)) utenti.set(u, { stanze: new Map(), chiavi: new Map() });
    const d = utenti.get(u);
    return { leggi: async (s, k) => d[s].get(k), scrivi: async (s, k, v) => { d[s].set(k, v); }, cancella: async () => true };
  };
}

let chiamate;
let server;

beforeAll(() => {
  if (!globalThis.crypto || !globalThis.crypto.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
});
beforeEach(async () => {
  _usaArchivio(archivioPerUtente());
  dimenticaElenco();
  dimenticaNomi();
  dimenticaSegreti();
  dimenticaInvitiPrivati();
  dimenticaInvitiMandati();
  finti.buste = [];
  await impostaUtenteNomi('alice');
  await impostaUtenteSegreti('alice');
  chiamate = [];
  server = {};
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opzioni = {}) => {
    const percorso = String(url).replace(/^https?:\/\/[^/]+/, '');
    const metodo = opzioni.method || 'GET';
    chiamate.push({ chiave: `${metodo} ${percorso.split('?')[0]}`, intestazioni: opzioni.headers || {}, corpo: opzioni.body ? JSON.parse(opzioni.body) : null });
    const r = server[`${metodo} ${percorso.split('?')[0]}`];
    if (r === undefined) return risposta({ detail: 'non previsto' }, 404);
    return typeof r === 'function' ? r(percorso, opzioni) : risposta(r);
  });
});
afterEach(() => vi.restoreAllMocks());

describe('M6a5d2a - gruppi privati senza iscrizioni', () => {
  it('creazione: al server solo il verificatore; segreto, nome, elenco e stato sul dispositivo', async () => {
    let verificatoreMandato = null;
    const stati = [];
    const stanza = await creaGruppoSenzaIscrizioni('Gita in montagna', 't', {
      crea: async (verificatore) => { verificatoreMandato = verificatore; return { id: STANZA, room_kind: 'consumer', workspace_id: null, is_corporate: false, verificatore_accesso: verificatore }; },
      statoIniziale: async (a) => { stati.push(a); return true; },
    });
    expect(stanza.id).toBe(STANZA);
    const segreto = segretoConfermato(STANZA);
    expect(segreto).toBeTruthy();
    expect(verificatoreMandato).toBe(await verificatoreDa(segreto));
    expect(nomeLocale(STANZA)).toBe('Gita in montagna');
    expect(await privataNota(STANZA)).toBe(true);
    expect(await senzaIscrizioni(STANZA)).toBe(true);
    expect(stati).toEqual([{ roomId: STANZA, token: 't' }]);
  });

  it('la rotta del server: POST /gruppi-senza-iscrizioni/ con il solo verificatore', async () => {
    server['POST /gruppi-senza-iscrizioni/'] = (_p, o) => risposta({ id: STANZA, name: '', room_kind: 'consumer', workspace_id: null, is_corporate: false, verificatore_accesso: JSON.parse(o.body).verificatore }, 201);
    const stanza = await api.creaStanzaPrivata('a'.repeat(64), 't');
    expect(stanza.id).toBe(STANZA);
    expect(chiamate[0].corpo).toEqual({ verificatore: 'a'.repeat(64) });
  });

  it('invito in un gruppo senza iscrizioni: solo la busta (niente invito del server) e invito ricordato', async () => {
    await creaGruppoSenzaIscrizioni('Gita', 't', {
      crea: async (v) => ({ id: STANZA, room_kind: 'consumer', workspace_id: null, is_corporate: false, verificatore_accesso: v }),
      statoIniziale: async () => true,
    });
    chiamate = [];
    expect(await invitaConNome(STANZA, 'bob', 't')).toEqual({ ok: true });
    expect(chiamate.filter((c) => c.chiave.includes('/invite'))).toEqual([]);
    expect(finti.buste.map((b) => [b[0], b[2]])).toEqual([['alice', { destinatario: 'bob', stanza: STANZA }]]);
    expect(await invitoMandato(STANZA, 'bob')).toBe(true);
  });

  it('inviti in attesa: anche quelli arrivati solo in busta; accettato sul dispositivo, la chat entra nell\'elenco', async () => {
    const segreto = nuovoSegretoStanza();
    const gettone = await gettoneDa(segreto);
    server['GET /rooms/invites'] = [];
    server[`GET /rooms/${STANZA}/scheda`] = (_p, o) => (o.headers['X-Palacan-Room-Token'] === gettone
      ? risposta({ id: STANZA, room_kind: 'consumer', verificatore_accesso: null })
      : risposta({ detail: 'no' }, 403));
    await registraInvitoPrivato('bob', { stanza: STANZA, segreto, nome: 'Gita' });
    const inviti = await api.getRoomInvites('t');
    expect(inviti).toEqual([expect.objectContaining({ id: `privato:${STANZA}`, room_id: STANZA, room_name: 'Gita', sender_username: 'bob' })]);
    // la scheda conferma il segreto con il suo verificatore
    server[`GET /rooms/${STANZA}/scheda`] = (_p, o) => (o.headers['X-Palacan-Room-Token'] === gettone
      ? verificatoreDa(segreto).then((v) => risposta({ id: STANZA, room_kind: 'consumer', verificatore_accesso: v }))
      : risposta({ detail: 'no' }, 403));
    expect(await api.acceptRoomInvite(`privato:${STANZA}`, 't')).toEqual({ ok: true, room_id: STANZA });
    expect(chiamate.filter((c) => c.chiave.includes('/accept'))).toEqual([]);
    expect(segretoConfermato(STANZA)).toBe(segreto);
    expect(await privataNota(STANZA)).toBe(true);
    expect(await senzaIscrizioni(STANZA)).toBe(true);
    expect(await invitoPrivato(STANZA)).toBe(null);
    expect(voceElenco(STANZA)).toMatchObject({ privata: true });
  });

  it('invito solo in busta rifiutato: sparisce, niente al server; invito del server con la busta: come prima', async () => {
    await registraInvitoPrivato('bob', { stanza: STANZA, segreto: nuovoSegretoStanza(), nome: 'Gita' });
    expect(await api.rejectRoomInvite(`privato:${STANZA}`, 't')).toEqual({ ok: true });
    expect(await invitoPrivato(STANZA)).toBe(null);
    expect(chiamate).toEqual([]);
    await registraInvitoPrivato('bob', { stanza: STANZA, segreto: nuovoSegretoStanza(), nome: 'Gita' });
    server['GET /rooms/invites'] = [{ id: 7, room_id: STANZA, room_name: '', sender_username: 'bob' }];
    const inviti = await api.getRoomInvites('t');
    expect(inviti.map((i) => i.id)).toEqual([7]);  // stesso gruppo: si mostra una volta sola
  });

  it('collegamenti: app, Dashboard, server', () => {
    const app = readFileSync('src/App.jsx', 'utf8');
    expect(app).toContain('await creaGruppoSenzaIscrizioni(name, authTokenRef.current)');
    expect(readFileSync('src/pages/Dashboard.jsx', 'utf8')).toContain("'palacan:inviti-cambiati'");
    expect(readFileSync('src/utils/nomiInviti.js', 'utf8')).toContain('await senzaIscrizioni(roomId)');
  });
});
