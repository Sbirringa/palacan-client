// tests/m6a1ElencoStanze.test.js  [palacan-m6a1]
//
// Blocco M, fase M6a1: elenco delle chat private e preferenze (preferita, silenziata, letto fino a) sul dispositivo,
// cifrati, nel backup; preferiti e silenziate delle chat private non vanno piu' al server. Le chat aziendali come prima.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { _usaArchivio, leggiDato } from '../src/utils/cronologiaLocale';
import { impostaUtenteNomi, dimenticaNomi } from '../src/utils/nomiStanze';
import { applicaElenco, privataNota, voceElenco, dimenticaElenco, _salvaSubito, VOCE_ELENCO } from '../src/utils/elencoStanze';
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
const PRIVATA = { id: '11111111-1111-1111-1111-111111111111', name: '', room_kind: 'consumer', is_corporate: false, workspace_id: null, is_favorite: true, notifications_muted: false, ultimo_numero: 7, unread_count: 2 };
const AZIENDALE = { id: '22222222-2222-2222-2222-222222222222', name: 'Reparto', room_kind: 'department', is_corporate: true, workspace_id: 'w1', is_favorite: false, notifications_muted: true, ultimo_numero: 3 };

let chiamate;
beforeAll(() => {
  if (!globalThis.crypto || !globalThis.crypto.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
});
beforeEach(async () => {
  _usaArchivio(archivioPerUtente());
  dimenticaElenco();
  dimenticaNomi();
  await impostaUtenteNomi('alice');
  chiamate = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opzioni = {}) => {
    chiamate.push(`${opzioni.method || 'GET'} ${String(url).replace(/^https?:\/\/[^/]+/, '')}`);
    if (String(url).endsWith('/rooms/')) return risposta([PRIVATA, AZIENDALE]);
    return risposta({ ok: true });
  });
});
afterEach(() => vi.restoreAllMocks());

describe('M6a1 - elenco e preferenze delle chat private sul dispositivo', () => {
  it('getRooms: la chat privata si ricorda (cifrata, nel backup); le preferenze del server si importano una volta', async () => {
    const stanze = await api.getRooms('t');
    const p = stanze.find((s) => s.id === PRIVATA.id);
    expect(p.is_favorite).toBe(true);
    expect(await privataNota(PRIVATA.id)).toBe(true);
    expect(await privataNota(AZIENDALE.id)).toBe(false);
    await _salvaSubito();
    const salvato = await leggiDato('alice', VOCE_ELENCO);
    expect(Object.keys(salvato)).toEqual([PRIVATA.id]);
    expect(salvato[PRIVATA.id]).toMatchObject({ privata: true, preferita: true, silenziata: false, ultimo: 7 });
    expect(VOCI_DATI_PERSONALI).toContain(VOCE_ELENCO);
  });

  it('preferita e silenziata di una chat privata: solo sul dispositivo, niente al server', async () => {
    await api.getRooms('t');
    chiamate = [];
    await api.unfavoriteRoom(PRIVATA.id, 't');
    await api.muteRoomNotifications(PRIVATA.id, 't');
    expect(chiamate).toEqual([]);
    expect(voceElenco(PRIVATA.id)).toMatchObject({ preferita: false, silenziata: true });
    const dopo = (await api.getRooms('t')).find((s) => s.id === PRIVATA.id);
    expect(dopo.is_favorite).toBe(false);
    expect(dopo.notifications_muted).toBe(true);  // il server dice ancora "preferita, non silenziata": vale il dispositivo
  });

  it('chat aziendale: preferiti e silenziate vanno al server come prima', async () => {
    await api.getRooms('t');
    chiamate = [];
    await api.favoriteRoom(AZIENDALE.id, 't');
    await api.unmuteRoomNotifications(AZIENDALE.id, 't');
    expect(chiamate).toEqual([`POST /rooms/${AZIENDALE.id}/favorite`, `POST /rooms/${AZIENDALE.id}/unmute-notifications`]);
    const dopo = (await api.getRooms('t')).find((s) => s.id === AZIENDALE.id);
    expect(dopo.notifications_muted).toBe(true);  // valore del server, invariato
  });

  it('letto fino a e uscita dalla chat', async () => {
    await api.getRooms('t');
    await api.markRoomRead(PRIVATA.id, 't');
    expect(voceElenco(PRIVATA.id).letto).toBe(7);
    await api.leaveRoom(PRIVATA.id, 't');
    expect(await privataNota(PRIVATA.id)).toBe(false);
  });

  it('senza utente (prima dell\'accesso): l\'elenco passa com\'e\'', async () => {
    dimenticaNomi();
    dimenticaElenco();
    const elenco = [{ ...PRIVATA, is_favorite: true }];
    expect(await applicaElenco(elenco)).toBe(elenco);
  });

  it('collegamenti: getRooms passa dall\'elenco del dispositivo', () => {
    const testo = readFileSync('src/apiService.js', 'utf8');
    expect(testo).toContain('ordinaStanze(await applicaElenco(res.map(normalizeRoom)))');
  });
});
