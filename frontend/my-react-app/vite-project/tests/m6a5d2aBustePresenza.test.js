// tests/m6a5d2aBustePresenza.test.js  [palacan-m6a5d2a]
//
// Buste senza una chat aperta: arrivano sul canale di presenza e l'app le apre li' (solo se nessuna chat e' aperta,
// cosi' non si aprono mai due volte); la conferma (ack) parte dal canale di presenza quando il socket della stanza non
// c'e'.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';

const finti = vi.hoisted(() => ({ presenza: [], aperto: true }));
vi.mock('../src/presenceClient', async (originale) => ({
  ...(await originale()),
  inviaSuPresenza: (m) => { if (!finti.aperto) return false; finti.presenza.push(m); return true; },
}));

import { sendAck } from '../src/wsClient';

describe('M6a5d2a - buste dal canale di presenza', () => {
  it('conferma: senza chat aperta parte dal canale di presenza', () => {
    expect(sendAck({ eventId: 'e1', clientMsgId: 'c1' })).toBe(true);
    expect(finti.presenza).toEqual([expect.objectContaining({ type: 'ack', event_id: 'e1', eventId: 'e1', client_msg_id: 'c1' })]);
    finti.aperto = false;  // nemmeno la presenza: come prima, scartata (il server la riconsegna)
    expect(sendAck({ eventId: 'e2' })).toBe(false);
  });

  it('collegamenti: presenza che apre le buste solo senza chat aperta, in entrambi i gestori', () => {
    const app = readFileSync('src/App.jsx', 'utf8');
    const volte = app.split("data?.type === 'to_device_event') && !wsStanzaAperta()").length - 1;
    expect(volte).toBe(2);
    expect(app).toContain("import { stanzaIdentificata as wsStanzaAperta } from './wsClient';");  // [palacan-m6b]
    expect(readFileSync('src/presenceClient.js', 'utf8')).toContain('export function inviaSuPresenza(');
  });
});
