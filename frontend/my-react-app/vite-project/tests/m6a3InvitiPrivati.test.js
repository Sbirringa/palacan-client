// tests/m6a3InvitiPrivati.test.js  [palacan-m6a3]
//
// Blocco M, fase M6a3: inviti ai gruppi privati come buste sigillate nella casella dell'invitato (id della chat,
// segreto e nome dentro la busta; il server vede solo il destinatario). Conservati cifrati sul dispositivo.
import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { _usaArchivio, leggiDato } from '../src/utils/cronologiaLocale';
import { impostaUtenteNomi, dimenticaNomi, nomeLocale } from '../src/utils/nomiStanze';
import { registraInvitoPrivato, invitoPrivato, accettaInvitoPrivato, rifiutaInvitoPrivato, dimenticaInvitiPrivati, VOCE_INVITI } from '../src/utils/invitiPrivati';
import { VOCI_DATI_PERSONALI } from '../src/utils/datiPersonali';

const STANZA = '33333333-3333-3333-3333-333333333333';

function archivioPerUtente() {
  const utenti = new Map();
  return (u) => {
    if (!utenti.has(u)) utenti.set(u, { stanze: new Map(), chiavi: new Map() });
    const d = utenti.get(u);
    return { leggi: async (s, k) => d[s].get(k), scrivi: async (s, k, v) => { d[s].set(k, v); }, cancella: async () => true };
  };
}

beforeAll(() => {
  if (!globalThis.crypto || !globalThis.crypto.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
});
beforeEach(async () => {
  _usaArchivio(archivioPerUtente());
  dimenticaInvitiPrivati();
  dimenticaNomi();
  await impostaUtenteNomi('bob');
});

describe('M6a3 - inviti privati sul dispositivo', () => {
  it('registrato, cifrato, nel backup; accettato: nome imparato e invito tolto', async () => {
    const avvisi = vi.fn();
    window.addEventListener('palacan:inviti-cambiati', avvisi);
    expect(await registraInvitoPrivato('alice', { stanza: STANZA, segreto: null, nome: 'Calcetto' })).toBe(true);
    expect(await invitoPrivato(STANZA)).toMatchObject({ da: 'alice', nome: 'Calcetto' });
    expect(Object.keys(await leggiDato('bob', VOCE_INVITI))).toEqual([STANZA]);
    expect(VOCI_DATI_PERSONALI).toContain(VOCE_INVITI);
    expect(await accettaInvitoPrivato(STANZA)).toBe(true);
    expect(nomeLocale(STANZA)).toBe('Calcetto');
    expect(await invitoPrivato(STANZA)).toBeNull();
    expect(avvisi).toHaveBeenCalledTimes(2);
    window.removeEventListener('palacan:inviti-cambiati', avvisi);
  });

  it('rifiutato: sparisce; id non valido, da se stessi o senza utente: niente', async () => {
    await registraInvitoPrivato('alice', { stanza: STANZA, nome: 'X' });
    expect(await rifiutaInvitoPrivato(STANZA)).toBe(true);
    expect(await invitoPrivato(STANZA)).toBeNull();
    expect(await registraInvitoPrivato('alice', { stanza: 'non-un-id', nome: 'X' })).toBe(false);
    expect(await registraInvitoPrivato('bob', { stanza: STANZA, nome: 'X' })).toBe(false);
    dimenticaNomi();
    dimenticaInvitiPrivati();
    expect(await registraInvitoPrivato('alice', { stanza: STANZA, nome: 'X' })).toBe(false);
  });

  it('collegamenti: busta d\'invito inviata, aperta e registrata; accettazione dal server unita alla busta', () => {
    const buste = readFileSync('src/utils/busteSigillate.js', 'utf8');
    expect(buste).toContain("export async function inviaInvitoSigillato(");
    expect(buste).toContain("const TIPI_SIGILLATI = new Set(['m.room_key', 'palacan.invito']);");
    const inviti = readFileSync('src/utils/nomiInviti.js', 'utf8');
    expect(inviti).toContain('inviaInvitoSigillato(');
    const app = readFileSync('src/App.jsx', 'utf8');
    expect(app).toContain("=== 'palacan.invito'");
    expect(app).toContain('registraInvitoPrivato(');
    const api = readFileSync('src/apiService.js', 'utf8');
    expect(api).toContain('accettaInvitoPrivato(');
  });
});
