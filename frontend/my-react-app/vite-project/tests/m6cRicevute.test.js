// tests/m6cRicevute.test.js  [palacan-m6c]
//
// Conferme di consegna senza mittente: per una busta anonima l'app chiede la ricevuta per qualche secondo e, quando il
// destinatario l'ha elaborata, passa al gestore della chat la conferma come se fosse arrivata dal server. Le conferme
// che arrivano dal canale di presenza (chat privata anonima) vanno anche loro al gestore della chat.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { spedisciAnonima, impostaConfermaAnonima, ATTESE_RICEVUTA_MS } from '../src/utils/consegnaAnonima';

const busta = { _conferma: 'k-abc', type: 'to_device', event_type: 'm.sealed', target_username: 'bea', content: { busta: 'QUJD' } };

afterEach(() => { vi.useRealTimers(); impostaConfermaAnonima(null); });

async function avanza(ms) {
  await vi.advanceTimersByTimeAsync(ms);
}

describe('M6c - ricevute delle buste anonime', () => {
  it('confermata al secondo controllo: arriva la conferma con il codice della busta', async () => {
    vi.useFakeTimers();
    const conferme = [];
    impostaConfermaAnonima((m) => conferme.push(m));
    const risposte = [false, true];
    const api = {
      mandaBustaAnonima: vi.fn(async () => ({ ok: true, ricevuta: 'r-1' })),
      leggiRicevuta: vi.fn(async () => risposte.shift()),
    };
    expect(spedisciAnonima(busta, () => {}, { chiaveDi: () => 'k'.repeat(64), api })).toBe(true);
    await avanza(ATTESE_RICEVUTA_MS[0] + ATTESE_RICEVUTA_MS[1] + 50);
    expect(api.leggiRicevuta).toHaveBeenCalledTimes(2);
    expect(conferme).toEqual([{ type: 'ack', event_id: 'r-1', eventId: 'r-1', client_msg_id: 'k-abc', clientMsgId: 'k-abc' }]);
  });

  it('mai confermata: smette dopo i tentativi; server che non la prende: ripiego, niente ricevuta', async () => {
    vi.useFakeTimers();
    const conferme = [];
    impostaConfermaAnonima((m) => conferme.push(m));
    const api = { mandaBustaAnonima: vi.fn(async () => ({ ok: true, ricevuta: 'r-2' })), leggiRicevuta: vi.fn(async () => false) };
    spedisciAnonima(busta, () => {}, { chiaveDi: () => 'k'.repeat(64), api });
    await avanza(ATTESE_RICEVUTA_MS.reduce((a, b) => a + b, 0) + 30000);
    expect(api.leggiRicevuta).toHaveBeenCalledTimes(ATTESE_RICEVUTA_MS.length);
    expect(conferme).toEqual([]);
    const ripiego = vi.fn();
    const giu = { mandaBustaAnonima: vi.fn(async () => false), leggiRicevuta: vi.fn() };
    spedisciAnonima(busta, ripiego, { chiaveDi: () => 'k'.repeat(64), api: giu });
    await avanza(20000);
    expect(ripiego).toHaveBeenCalledTimes(1);
    expect(giu.leggiRicevuta).not.toHaveBeenCalled();
  });

  it('collegamenti: busta con il codice, presenza e ricevute verso il gestore della chat', () => {
    expect(readFileSync('src/utils/busteSigillate.js', 'utf8')).toContain('_conferma: codice,');
    const pc = readFileSync('src/presenceClient.js', 'utf8');
    expect(pc).toContain("if (data?.type === 'ack' && gestoreConferme) {");
    const ws = readFileSync('src/wsClient.js', 'utf8');
    expect(ws).toContain('impostaConfermaAnonima(confermaAllaChat);');
    expect(ws).toContain('impostaGestoreConferme(confermaAllaChat);');
    expect(readFileSync('src/apiService.js', 'utf8')).toContain('/recapito/ricevuta/');
  });
});
