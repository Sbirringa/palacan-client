// tests/m6cSegnaliAnonimi.test.js  [palacan-m6c]
//
// Blocco M, fase M6c: nelle chat private i segnali di chiamata partono senza token e arrivano senza mittente
// ("anonimo"). Chi chiama si legge DENTRO il segnale cifrato, e vale solo se la chiave della chat e' stata creata
// proprio da lui (come per i segnali con mittente). Le risposte vanno a "nome:<utente>".
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const finti = vi.hoisted(() => ({ creatore: null }));
// [palacan-m6c-prova] moduli finti PARZIALI: il resto dell'app (apiService) ne usa anche altre funzioni
vi.mock('../src/utils/creatoriChiavi', async (originale) => ({ ...(await originale()), leggiCreatore: () => finti.creatore }));
vi.mock('../src/utils/firmaAutore', async (originale) => ({ ...(await originale()), verificaAttestato: () => 'assente' }));

import { apriSegnale, _azzeraSegnali } from '../src/utils/segnaliChiamata';
import { signalCall } from '../src/apiService';

const STANZA = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const olm = (contenuto, indice = 1) => ({
  decryptGroupMessage: () => ({ plaintext: JSON.stringify(contenuto), message_index: indice }),
  safeParseOlmPayload: (t) => JSON.parse(t),
});
const contenuto = (da) => ({ tipo: 'segnale_chiamata', chiamata: { v: 1, segnale: 'invite', stanza: STANZA, da, quando: Date.now(), dati: { video: true } } });
const evento = (extra = {}) => ({
  signal_type: 'invite', room_id: STANZA, from_user_id: null, from_username: null, anonimo: true,
  data: { e2e: 'palacan-chiamata-v1', session_id: 'S1', ciphertext: 'x' }, ...extra,
});

beforeEach(() => { _azzeraSegnali(); finti.creatore = { utente: 'bea', verifica: 'coerente', stanza: STANZA }; });
afterEach(() => { vi.unstubAllGlobals(); });

describe('M6c - segnali di chiamata senza mittente', () => {
  it('anonimo: chi chiama si legge dentro, se la chiave e\' sua; l\'evento lo porta per le risposte', () => {
    const e = evento();
    expect(apriSegnale({ olm: olm(contenuto('bea')), evento: e, sessioni: { S1: {} }, io: 'ada' })).toEqual({ stato: 'ok', dati: { video: true } });
    expect(e.from_username).toBe('bea');
    expect(e.from_user_id).toBe('nome:bea');
  });

  it('anonimo con un altro nome dentro (chiave di bea): scartato', () => {
    expect(apriSegnale({ olm: olm(contenuto('cia'), 2), evento: evento(), sessioni: { S1: {} }, io: 'ada' }).motivo).toBe('autore_diverso');
  });

  it('anonimo da noi stessi: scartato', () => {
    finti.creatore = { utente: 'ada', verifica: 'propria', stanza: STANZA };
    expect(apriSegnale({ olm: olm(contenuto('ada'), 3), evento: evento(), sessioni: { S1: {} }, io: 'ada' }).motivo).toBe('da_noi');
  });

  it('senza mittente e senza "anonimo": come prima, incompleto', () => {
    expect(apriSegnale({ olm: olm(contenuto('bea'), 4), evento: evento({ anonimo: undefined }), sessioni: { S1: {} }, io: 'ada' }).motivo).toBe('evento_incompleto');
  });

  it('con mittente dichiarato: come prima, deve coincidere con quello dentro', () => {
    expect(apriSegnale({ olm: olm(contenuto('bea'), 5), evento: evento({ anonimo: undefined, from_username: 'cia' }), sessioni: { S1: {} }, io: 'ada' }).motivo).toBe('mittente_diverso');
  });

  it('collegamento: apiService usa /calls/segnale con il gettone e "nome:"', async () => {
    const { readFileSync } = await import('node:fs');
    const api = readFileSync('src/apiService.js', 'utf8');
    expect(api).toContain('`${API_URL}/calls/segnale`');
    expect(api).toContain("targetUserId.startsWith('nome:')");
    expect(typeof signalCall).toBe('function');
  });
});
