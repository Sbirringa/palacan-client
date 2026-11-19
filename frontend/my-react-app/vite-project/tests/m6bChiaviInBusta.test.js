// tests/m6bChiaviInBusta.test.js  [palacan-m6b]
//
// Blocco M, fase M6b: sul canale anonimo della chat non passano to_device in chiaro. La richiesta di chiavi mancanti
// (m.room_key_request) e le chiavi inoltrate tra membri (m.forwarded_room_key, N5) viaggiano in busta sigillata
// come le chiavi di stanza: il server vede solo il destinatario, non chi chiede ne' per quale chat.
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';

const finti = vi.hoisted(() => ({ coppia: null, pubblica: null }));
vi.mock('../src/utils/busta', () => ({
  bustaSupportata: async () => true,
  bustaPubblica: async () => finti.pubblica,
  chiavePrivataBusta: async () => finti.coppia.privateKey,
  semeBustaPq: async () => null,
}));
vi.mock('../src/apiService', async (originale) => ({
  ...(await originale()),
  queryMatrixKeys: async (utente) => ({ device_keys: { [utente]: { D1: { keys: { 'curve25519:D1': 'CHIAVE-DI-ADA' } } } } }),
}));

import { sigilla, apriBustaRicevuta, _azzeraCache } from '../src/utils/busteSigillate';

const STANZA = '99999999-9999-9999-9999-999999999999';

beforeAll(async () => {
  if (!globalThis.crypto || !globalThis.crypto.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
  finti.coppia = await crypto.subtle.generateKey({ name: 'X25519' }, true, ['deriveBits']);
  const grezza = new Uint8Array(await crypto.subtle.exportKey('raw', finti.coppia.publicKey));
  finti.pubblica = btoa(String.fromCharCode(...grezza));
});

async function bustaPer(eventType, content) {
  _azzeraCache();
  const busta = await sigilla(finti.pubblica, {
    v: 1, sender: 'ada', sender_key: 'CHIAVE-DI-ADA', event_type: eventType, client_msg_id: 'k-1',
    algorithm: 'm.olm.v1.curve25519-aes-sha2', content,
  });
  return { type: 'to_device', event_type: 'm.sealed', id: 'e1', content: { busta } };
}

describe('M6b - richieste e chiavi inoltrate (N5) in busta sigillata', () => {
  it('la richiesta di chiavi si apre: mittente verificato, stanza dentro la busta', async () => {
    const aperta = await apriBustaRicevuta('bea', 'token', await bustaPer('m.room_key_request', { room_id: STANZA, requesting_device_id: 'D9' }));
    expect(aperta).toMatchObject({ event_type: 'm.room_key_request', sender: 'ada', sender_key: 'CHIAVE-DI-ADA', room_id: null });
    expect(aperta.content).toEqual({ room_id: STANZA, requesting_device_id: 'D9' });
  });

  it('le chiavi inoltrate si aprono con il contenuto Olm intatto', async () => {
    const content = { algorithm: 'm.olm.v1.curve25519-aes-sha2', sender_key: 'CHIAVE-DI-ADA', ciphertext: { X: { type: 0, body: 'b' } } };
    const aperta = await apriBustaRicevuta('bea', 'token', await bustaPer('m.forwarded_room_key', content));
    expect(aperta).toMatchObject({ event_type: 'm.forwarded_room_key', sender: 'ada' });
    expect(aperta.content).toEqual(content);
  });

  it('un tipo non previsto in busta resta scartato', async () => {
    expect(await apriBustaRicevuta('bea', 'token', await bustaPer('m.qualcosa', {}))).toBeNull();
  });

  it('collegamenti: busta per richieste e risposte, App le manda con inviaChiaveDiStanza', () => {
    const buste = readFileSync('src/utils/busteSigillate.js', 'utf8');
    expect(buste).toContain("const TIPI_IN_BUSTA = new Set(['m.room_key', 'm.room_key_request', 'm.forwarded_room_key']);");
    expect(buste).toContain('TIPI_IN_BUSTA.has(parametri.eventType)');
    expect(buste).toContain('event_type: parametri.eventType,');
    const app = readFileSync('src/App.jsx', 'utf8');
    expect(app).toContain("inviaChiaveDiStanza(io, token, {  // [palacan-m6b]");
    expect(app).toContain('inviaToDevice: (parametri) => inviaChiaveDiStanza(username, token, parametri),');
  });
});
