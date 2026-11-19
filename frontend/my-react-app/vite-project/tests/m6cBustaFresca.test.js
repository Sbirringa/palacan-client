// tests/m6cBustaFresca.test.js  [palacan-m6c]
//
// Chi ha azzerato le sue sessioni (session_reset: browser nuovo, account ripristinato) ha quasi sempre anche una busta
// nuova. Chi riceve il segnale dimentica la busta ricordata di quella persona: la prossima busta sigillata usa quella
// nuova, invece di una che il browser nuovo non sa aprire (la chiave di stanza o la risposta N5 andavano perse).
import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';

import { connect, disconnect, impostaDopoReset } from '../src/wsClient';

class FintoSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;
  static ultimo = null;
  constructor() { this.readyState = 0; FintoSocket.ultimo = this; }
  send() {}
  close() { this.readyState = 3; }
}

beforeAll(() => { globalThis.WebSocket = FintoSocket; });
afterEach(() => { impostaDopoReset(null); disconnect({ clearSessionParams: true, clearQueue: true }); });

describe('M6c - busta fresca dopo un session_reset', () => {
  it('il segnale con il nome di chi lo manda: si dimentica la sua busta', () => {
    const dimentica = vi.fn();
    impostaDopoReset(dimentica);
    connect('stanza-x', 'token', { onMessage: () => {} });
    const ws = FintoSocket.ultimo;
    ws.readyState = 1;
    ws.onopen?.();
    ws.onmessage?.({ data: JSON.stringify({ type: 'session_reset', sender_username: 'bea', room_id: 'stanza-x' }) });
    ws.onmessage?.({ data: JSON.stringify({ type: 'room_encrypted', room_id: 'stanza-x' }) });
    expect(dimentica).toHaveBeenCalledTimes(1);
    expect(dimentica).toHaveBeenCalledWith('bea');
  });

  it('un errore del gestore non ferma i messaggi', () => {
    impostaDopoReset(() => { throw new Error('x'); });
    const onMessage = vi.fn();
    connect('stanza-y', 'token', { onMessage });
    const ws = FintoSocket.ultimo;
    ws.readyState = 1;
    ws.onopen?.();
    ws.onmessage?.({ data: JSON.stringify({ type: 'session_reset', sender_username: 'bea', room_id: 'stanza-y' }) });
    expect(onMessage).toHaveBeenCalledTimes(1);
  });

  it('collegamenti: busteSigillate dimentica la busta di chi ha mandato il segnale (anche dalla chat anonima)', () => {
    const buste = readFileSync('src/utils/busteSigillate.js', 'utf8');
    expect(buste).toContain('impostaDopoReset((chi) => dimenticaBustaDi(chi));');
    const ws = readFileSync('src/wsClient.js', 'utf8');
    expect(ws).toContain('dopoReset(chi);  // [palacan-m6c]');
  });
});
