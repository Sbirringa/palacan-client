// tests/m6bCanaleAnonimo.test.js  [palacan-m6b]
//
// Blocco M, fase M6b: il WebSocket di una chat privata con il segreto confermato si apre con il SOLO gettone di
// stanza (niente token: il server non sa chi c'e'). Buste sigillate e conferme partono dal canale di presenza; il
// segnale "ho azzerato le mie sessioni" porta chi lo manda cifrato col segreto della stanza.
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';

const finti = vi.hoisted(() => ({ presenza: [] }));
vi.mock('../src/presenceClient', async (originale) => ({
  ...(await originale()),
  inviaSuPresenza: (m) => { finti.presenza.push(m); return true; },
}));

import { _usaArchivio } from '../src/utils/cronologiaLocale';
import {
  impostaUtenteSegreti, dimenticaSegreti, registraStanzaSegreto, confermaSegreto, nuovoSegretoStanza, verificatoreDa,
  gettoneDa, stanzaAnonima, gettonePronto, cifraChi, apriChi,
} from '../src/utils/segretiStanze';
import { connect, disconnect, sendMessage, sendAck, sendSessionReset, stanzaIdentificata, isConnected } from '../src/wsClient';

const STANZA = '66666666-6666-6666-6666-666666666666';
const ALTRA = '77777777-7777-7777-7777-777777777777';
const AZIENDALE = '88888888-8888-8888-8888-888888888888';
const aspetta = (ms = 30) => new Promise((ok) => setTimeout(ok, ms));

class FintoSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;
  static istanze = [];
  constructor(url) {
    this.url = url;
    this.readyState = FintoSocket.CONNECTING;
    this.inviati = [];
    FintoSocket.istanze.push(this);
  }
  send(testo) { this.inviati.push(JSON.parse(testo)); }
  close() { this.readyState = FintoSocket.CLOSED; }
  apri() { this.readyState = FintoSocket.OPEN; this.onopen?.(); }
  ricevi(dati) { this.onmessage?.({ data: JSON.stringify(dati) }); }
}

function archivio() {
  const d = { stanze: new Map(), chiavi: new Map() };
  return () => ({ leggi: async (s, k) => d[s].get(k), scrivi: async (s, k, v) => { d[s].set(k, v); }, cancella: async () => true });
}

async function segretoPer(stanza) {
  const segreto = nuovoSegretoStanza();
  confermaSegreto(stanza, segreto, await verificatoreDa(segreto));
  return segreto;
}

async function apriChat(stanza, callbacks = {}) {
  connect(stanza, 'token-di-ada', callbacks);
  const ws = FintoSocket.istanze[FintoSocket.istanze.length - 1];
  ws.apri();
  await aspetta();
  return ws;
}

beforeAll(() => {
  if (!globalThis.crypto || !globalThis.crypto.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
  globalThis.WebSocket = FintoSocket;
});
beforeEach(async () => {
  _usaArchivio(archivio());
  dimenticaSegreti();
  await impostaUtenteSegreti('ada');
  finti.presenza.length = 0;
  FintoSocket.istanze = [];
});
afterEach(() => {
  vi.useRealTimers();
  disconnect({ clearSessionParams: true, clearQueue: true });
});

describe('M6b - segreto di stanza: chat anonime e nome cifrato', () => {
  it('solo le chat private con il segreto confermato sono anonime', async () => {
    const segreto = await segretoPer(STANZA);
    expect(stanzaAnonima(STANZA)).toBe(true);
    expect(await gettonePronto(STANZA)).toBe(await gettoneDa(segreto));
    expect(stanzaAnonima(ALTRA)).toBe(false);
    expect(await gettonePronto(ALTRA)).toBe(null);
    registraStanzaSegreto(AZIENDALE, { is_corporate: true });
    await segretoPer(AZIENDALE);
    expect(stanzaAnonima(AZIENDALE)).toBe(false);
  });

  it('il nome si legge solo con il segreto di quella chat, e la lunghezza non lo tradisce', async () => {
    await segretoPer(STANZA);
    await segretoPer(ALTRA);
    const corto = await cifraChi(STANZA, 'al');
    const lungo = await cifraChi(STANZA, 'un_nome_utente_molto_piu_lungo');
    expect(corto.length).toBe(lungo.length);
    expect(await apriChi(STANZA, corto)).toBe('al');
    expect(await apriChi(STANZA, await cifraChi(STANZA))).toBe('ada');
    expect(await apriChi(ALTRA, corto)).toBe(null);
    const alterato = corto.slice(0, 20) + (corto[20] === 'A' ? 'B' : 'A') + corto.slice(21);
    expect(await apriChi(STANZA, alterato)).toBe(null);
    expect(await apriChi(STANZA, 'spazzatura')).toBe(null);
    expect(await cifraChi(ALTRA + 'x', 'ada')).toBe(null);
  });
});

describe('M6b - WebSocket della chat privata', () => {
  it('si autentica con il solo gettone, poi parte onOpen', async () => {
    const segreto = await segretoPer(STANZA);
    const onOpen = vi.fn();
    const ws = await apriChat(STANZA, { onOpen });
    expect(ws.inviati[0]).toEqual({ type: 'auth', gettone_stanza: await gettoneDa(segreto) });
    expect(JSON.stringify(ws.inviati)).not.toContain('token-di-ada');
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(isConnected()).toBe(true);
    expect(stanzaIdentificata()).toBe(false);
  });

  it('chat senza segreto (o aziendale): come prima, con il token', async () => {
    const ws = await apriChat(ALTRA);
    expect(ws.inviati[0]).toEqual({ type: 'auth', token: 'token-di-ada' });
    expect(stanzaIdentificata()).toBe(true);
  });

  it('buste sigillate e conferme partono dalla presenza, il resto non passa dal canale anonimo', async () => {
    await segretoPer(STANZA);
    const ws = await apriChat(STANZA);
    const busta = { type: 'to_device', event_type: 'm.sealed', target_username: 'bea', content: { b: 1 } };
    expect(sendMessage(busta)).toBe(true);
    expect(sendAck({ eventId: 'e1' })).toBe(true);
    expect(finti.presenza.map((m) => m.type)).toEqual(['to_device', 'ack']);
    expect(sendMessage({ type: 'room_encrypted', room_id: STANZA, cipher_body: 'x' })).toBe(false);
    expect(sendMessage({ type: 'to_device', event_type: 'm.room_key', target_username: 'bea', content: {} })).toBe(false);
    expect(ws.inviati.map((m) => m.type)).toEqual(['auth']);
  });

  it('session_reset: parte con il nome cifrato, e chi lo riceve legge il nome', async () => {
    await segretoPer(STANZA);
    const onMessage = vi.fn();
    const ws = await apriChat(STANZA, { onMessage });
    expect(sendSessionReset({ roomId: STANZA })).toBe(true);
    await aspetta();
    const segnale = ws.inviati.find((m) => m.type === 'session_reset');
    expect(segnale).toBeTruthy();
    expect(segnale.sender_username).toBeUndefined();
    expect(JSON.stringify(segnale)).not.toContain('"ada"');
    expect(await apriChi(STANZA, segnale.chi)).toBe('ada');

    ws.ricevi({ type: 'session_reset', chi: await cifraChi(STANZA, 'bea'), room_id: STANZA, roomId: STANZA });
    ws.ricevi({ type: 'session_reset', chi: 'non-valido', room_id: STANZA, roomId: STANZA });
    await aspetta();
    const reset = onMessage.mock.calls.map(([d]) => d).filter((d) => d.type === 'session_reset');
    expect(reset).toHaveLength(1);
    expect(reset[0].sender_username).toBe('bea');
  });

  it('gettone rifiutato (1008): si riapre con il gettone, al massimo 3 volte', async () => {
    await segretoPer(STANZA);
    let ws = await apriChat(STANZA);
    vi.useFakeTimers();
    for (let i = 0; i < 4; i += 1) {
      ws.onclose?.({ code: 1008 });
      vi.advanceTimersByTime(40000);
      ws = FintoSocket.istanze[FintoSocket.istanze.length - 1];
    }
    expect(FintoSocket.istanze).toHaveLength(4);  // la prima + 3 tentativi
  });

  it('App: i gestori della presenza aprono le buste anche con la chat anonima aperta', () => {
    const app = readFileSync('src/App.jsx', 'utf8');
    expect(app).toContain("import { stanzaIdentificata as wsStanzaAperta } from './wsClient';");
  });
});
