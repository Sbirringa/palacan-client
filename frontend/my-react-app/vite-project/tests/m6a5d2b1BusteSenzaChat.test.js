// tests/m6a5d2b1BusteSenzaChat.test.js  [palacan-m6a5d2b1]
//
// Una busta sigillata (invito, ingresso, chiave) scritta quando non c'e' nessuna chat aperta parte dal canale di
// presenza invece di restare in una coda che non si svuota mai (prima: "messo in coda" e mai consegnata).
import { describe, it, expect, vi } from 'vitest';

const finti = vi.hoisted(() => ({ presenza: [], aperto: true }));
vi.mock('../src/presenceClient', async (originale) => ({
  ...(await originale()),
  inviaSuPresenza: (m) => { if (!finti.aperto) return false; finti.presenza.push(m); return true; },
}));

import { sendMessage } from '../src/wsClient';

describe('M6a5d2b1 - buste sigillate senza una chat aperta', () => {
  it('busta sigillata: parte dal canale di presenza; il resto resta come prima (in coda)', () => {
    const busta = { type: 'to_device', event_type: 'm.sealed', target_username: 'ada', content: { busta: 'x' } };
    expect(sendMessage(busta)).toBe(true);
    expect(finti.presenza).toEqual([busta]);
    expect(sendMessage({ type: 'to_device', event_type: 'm.room_key', target_username: 'ada', content: {} })).toBe(false);
    expect(sendMessage({ type: 'room_encrypted', content: {} })).toBe(false);
    expect(finti.presenza).toHaveLength(1);
    finti.aperto = false;  // nemmeno la presenza: in coda come prima
    expect(sendMessage({ ...busta })).toBe(false);
  });
});
