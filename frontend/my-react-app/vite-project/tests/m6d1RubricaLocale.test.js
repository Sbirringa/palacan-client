// tests/m6d1RubricaLocale.test.js  [palacan-m6d1]
//
// Blocco M, fase M6d1: la rubrica vive sul dispositivo (cifrata, nel backup). Finche' il server la tiene il
// dispositivo la ricorda; quando il server non risponde vale quella del dispositivo. Chi usa getContacts non cambia.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { _usaArchivio, leggiDato, salvaDato } from '../src/utils/cronologiaLocale';
import { impostaUtenteNomi, dimenticaNomi } from '../src/utils/nomiStanze';
import { VOCE_RUBRICA, contattiLocali, aggiungiContatto, togliContatto, ricordaDalServer } from '../src/utils/rubricaLocale';
import { VOCI_DATI_PERSONALI, esportaDatiPersonali, importaDatiPersonali } from '../src/utils/datiPersonali';
import * as api from '../src/apiService';

// [palacan-m6d3] queste prove riguardano lo specchio della rubrica del server, che resta per gli utenti AZIENDALI; per i Free la
// rubrica e' solo sul dispositivo (m6d3RubricaSoloLocale.test.js)
vi.mock('../src/secureStorage', () => ({ getSecureItem: async (k) => (k === 'workspace_id' ? 'w1' : null), setSecureItem: async () => {} }));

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
const BOB = { id: 'b0b', username: 'bob', created_at: null };
const CARLA = { id: 'ca7', username: 'carla', created_at: null };

let rubricaServer;
let serverGiu;
let chiamate;
beforeAll(() => {
  if (!globalThis.crypto || !globalThis.crypto.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
});
beforeEach(async () => {
  _usaArchivio(archivioPerUtente());
  dimenticaNomi();
  await impostaUtenteNomi('alice');
  rubricaServer = [BOB, CARLA];
  serverGiu = false;
  chiamate = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opzioni = {}) => {
    const via = String(url).replace(/^https?:\/\/[^/]+/, '').split('?')[0];
    chiamate.push(`${opzioni.method || 'GET'} ${via}`);
    if (via.endsWith('/contacts/')) {
      if (serverGiu) return risposta({ detail: 'Gone' }, 410);
      return risposta(rubricaServer);
    }
    return risposta({ ok: true });
  });
});
afterEach(() => vi.restoreAllMocks());

const nomi = (elenco) => elenco.map((c) => c.username).sort();

describe('M6d1 - rubrica sul dispositivo', () => {
  it('getContacts: la risposta del server non cambia e la rubrica si ricorda cifrata, nel backup', async () => {
    const elenco = await api.getContacts('t');
    expect(nomi(elenco)).toEqual(['bob', 'carla']);
    expect(elenco[0]).toMatchObject({ id: 'b0b', username: 'bob', identity_key: null });
    const salvata = await leggiDato('alice', VOCE_RUBRICA);
    expect(Object.keys(salvata).sort()).toEqual(['bob', 'carla']);
    expect(salvata.bob).toEqual({ id: 'b0b', username: 'bob', origine: 'server', rimosso: false });
    expect(VOCI_DATI_PERSONALI).toContain(VOCE_RUBRICA);
  });

  it('server che non risponde (410, dal taglio M6d3): vale la rubrica del dispositivo, nella stessa forma', async () => {
    await api.getContacts('t');
    serverGiu = true;
    const elenco = await api.getContacts('t');
    expect(nomi(elenco)).toEqual(['bob', 'carla']);
    expect(elenco.find((c) => c.username === 'bob')).toMatchObject({ id: 'b0b', is_active: true });
  });

  it('chi non c\'e\' piu\' sul server si segna rimosso; i contatti nati sul dispositivo restano', async () => {
    await api.getContacts('t');
    await aggiungiContatto({ username: 'dario' }, 'locale');
    rubricaServer = [BOB];
    await api.getContacts('t');
    serverGiu = true;
    expect(nomi(await api.getContacts('t'))).toEqual(['bob', 'dario']);
    const salvata = await leggiDato('alice', VOCE_RUBRICA);
    expect(salvata.carla.rimosso).toBe(true);
  });

  it('una risposta strana del server non svuota la rubrica', async () => {
    await api.getContacts('t');
    expect(await ricordaDalServer(null)).toBe(false);
    rubricaServer = { non: 'un elenco' };
    expect(await api.getContacts('t')).toEqual([]);
    expect(nomi(await contattiLocali())).toEqual(['bob', 'carla']);
  });

  it('accettare, richiesta reciproca e togliere aggiornano anche il dispositivo', async () => {
    await api.acceptContactRequest('eva', 't');
    expect(nomi(await contattiLocali())).toEqual(['eva']);
    await aggiungiContatto('franco');  // [palacan-m6d2] la richiesta reciproca dei Free ora e' in busta (m6d2RichiesteContatto.test.js)
    expect(nomi(await contattiLocali())).toEqual(['eva', 'franco']);
    globalThis.fetch.mockImplementation(async () => risposta({ ok: true }));
    await api.removeContact('eva', 't');
    expect(nomi(await contattiLocali())).toEqual(['franco']);
    expect((await leggiDato('alice', VOCE_RUBRICA)).eva.rimosso).toBe(true);
  });

  it('se la rimozione fallisce sul server, il contatto resta anche sul dispositivo', async () => {
    await api.getContacts('t');
    globalThis.fetch.mockImplementation(async () => risposta({ detail: 'no' }, 500));
    await expect(api.removeContact('bob', 't')).rejects.toBeTruthy();
    expect(nomi(await contattiLocali())).toEqual(['bob', 'carla']);
  });

  it('la prima volta importa la copia A4.3b gia\' sul dispositivo', async () => {
    await salvaDato('alice', 'specchio_contatti', { aggiornato: 'x', dati: [BOB, { username: '' }, null] });
    serverGiu = true;
    const elenco = await api.getContacts('t');
    expect(nomi(elenco)).toEqual(['bob']);
    expect(Object.keys(await leggiDato('alice', VOCE_RUBRICA))).toEqual(['bob']);
  });

  it('dispositivo nuovo: la rubrica torna dal backup; un contatto tolto non ricompare unendo un backup vecchio', async () => {
    await api.getContacts('t');
    const backup = await esportaDatiPersonali('alice');
    expect(Object.keys(backup[VOCE_RUBRICA]).sort()).toEqual(['bob', 'carla']);

    _usaArchivio(archivioPerUtente());  // dispositivo nuovo
    await importaDatiPersonali('alice', backup);
    expect(nomi(await contattiLocali())).toEqual(['bob', 'carla']);

    await togliContatto('carla');
    await importaDatiPersonali('alice', backup);  // il backup vecchio ha ancora carla: vince il dispositivo
    expect(nomi(await contattiLocali())).toEqual(['bob']);
  });

  it('senza utente (prima dell\'accesso): nessuna rubrica, l\'errore del server arriva come prima', async () => {
    dimenticaNomi();
    serverGiu = true;
    await expect(api.getContacts('t')).rejects.toBeTruthy();
    expect(await contattiLocali()).toBe(null);
    expect(await aggiungiContatto('bob')).toBe(false);
  });

  it('se stessi e nomi vuoti non entrano; le operazioni in parallelo non si perdono', async () => {
    expect(await aggiungiContatto('alice')).toBe(false);
    expect(await aggiungiContatto({ username: '  ' })).toBe(false);
    await Promise.all(['g1', 'g2', 'g3', 'g4'].map((n) => aggiungiContatto(n)));
    expect(nomi(await contattiLocali())).toEqual(['g1', 'g2', 'g3', 'g4']);
  });
});
