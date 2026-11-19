// tests/listeLocali.test.js  [palacan-liste_locali]
//
// Blocco M: per gli utenti Free le liste personali delle chat vivono sul dispositivo (cifrate, nel backup); il server
// non sa ne' i nomi ne' quali chat ci sono dentro. Dal server le liste di prima si importano una volta. Aziendali: come
// prima. In piu': nella build di produzione i messaggi di console (tranne gli errori) si tolgono dal codice.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';

const stato = vi.hoisted(() => ({ azienda: null }));
vi.mock('../src/secureStorage', () => ({
  getSecureItem: async (k) => (k === 'workspace_id' ? stato.azienda : null),
  setSecureItem: async () => {},
}));

import { _usaArchivio, leggiDato } from '../src/utils/cronologiaLocale';
import { impostaUtenteNomi, dimenticaNomi } from '../src/utils/nomiStanze';
import { VOCE_LISTE, listeSulDispositivo, creaLista, eliminaLista } from '../src/utils/listeLocali';
import { VOCI_DATI_PERSONALI, importaDatiPersonali } from '../src/utils/datiPersonali';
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

const risposta = (dati, stato_ = 200) => new Response(JSON.stringify(dati), { status: stato_, headers: { 'Content-Type': 'application/json' } });
let chiamate;
let listeServer;
let rispostaListe;

beforeAll(() => {
  if (!globalThis.crypto || !globalThis.crypto.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
});
beforeEach(async () => {
  _usaArchivio(archivioPerUtente());
  dimenticaNomi();
  stato.azienda = null;
  await impostaUtenteNomi('alice');
  chiamate = [];
  listeServer = [];
  rispostaListe = null;
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opzioni = {}) => {
    const via = String(url).replace(/^https?:\/\/[^/]+/, '').split('?')[0];
    chiamate.push(`${opzioni.method || 'GET'} ${via}`);
    if (via.startsWith('/rooms/custom-lists')) return rispostaListe || risposta(opzioni.method && opzioni.method !== 'GET' ? { id: 'srv', name: 'x', room_ids: [] } : listeServer);
    return risposta({ ok: true });
  });
});
afterEach(() => vi.restoreAllMocks());

const alServer = () => chiamate.filter((c) => c.includes('/rooms/custom-lists'));

describe('liste personali dei Free sul dispositivo', () => {
  it('creare, rinominare, aggiungere, togliere, eliminare: niente al server (oltre all\'importazione una tantum)', async () => {
    expect(await api.getCustomLists('t')).toEqual([]);
    const lavoro = await api.createCustomList('  Lavoro  ', 't');
    expect(lavoro).toMatchObject({ name: 'Lavoro', room_ids: [] });
    await api.addRoomToList(lavoro.id, 'stanza-1', 't');
    await api.addRoomToList(lavoro.id, 'stanza-1', 't');
    await api.addRoomToList(lavoro.id, 'stanza-2', 't');
    await api.removeRoomFromList(lavoro.id, 'stanza-1', 't');
    await api.renameCustomList(lavoro.id, 'Ufficio', 't');
    expect(await api.getCustomLists('t')).toEqual([{ id: lavoro.id, name: 'Ufficio', room_ids: ['stanza-2'] }]);
    await api.deleteCustomList(lavoro.id, 't');
    expect(await api.getCustomLists('t')).toEqual([]);
    expect(alServer()).toEqual(['GET /rooms/custom-lists']);  // solo l'importazione, una volta
  });

  it('le liste del server si importano una volta, con le loro chat; poi il server non viene piu\' interpellato', async () => {
    listeServer = [{ id: 'l1', name: 'Famiglia', room_ids: ['a', 'b'] }];
    expect(await api.getCustomLists('t')).toEqual([{ id: 'l1', name: 'Famiglia', room_ids: ['a', 'b'] }]);
    listeServer = [{ id: 'l2', name: 'Altro', room_ids: [] }];
    expect((await api.getCustomLists('t')).map((l) => l.id)).toEqual(['l1']);
    expect(alServer()).toHaveLength(1);
  });

  it('server gia\' senza liste (410 dopo la migrazione): si segna importato e vale il dispositivo', async () => {
    rispostaListe = risposta({ detail: 'Gone' }, 410);
    expect(await api.getCustomLists('t')).toEqual([]);
    await api.getCustomLists('t');
    expect(alServer()).toHaveLength(1);
  });

  it('lista inesistente o nome vuoto: errore, niente salvato', async () => {
    await expect(api.addRoomToList('nessuna', 'a', 't')).rejects.toThrow('Lista non trovata');
    await expect(api.createCustomList('   ', 't')).rejects.toThrow('Nome lista obbligatorio');
    expect(await listeSulDispositivo()).toEqual([]);
  });

  it('nel backup delle chiavi; una lista eliminata non ricompare unendo un backup piu\' vecchio', async () => {
    expect(VOCI_DATI_PERSONALI).toContain(VOCE_LISTE);
    const l = await creaLista('Vecchia');
    const backup = { [VOCE_LISTE]: { ...(await leggiDato('alice', VOCE_LISTE)) } };
    await eliminaLista(l.id);
    await importaDatiPersonali('alice', backup);
    expect(await listeSulDispositivo()).toEqual([]);
  });

  it('aziendali: come prima (server)', async () => {
    stato.azienda = 'w1';
    await api.getCustomLists('t');
    await api.createCustomList('Reparto', 't');
    expect(alServer()).toEqual(['GET /rooms/custom-lists', 'POST /rooms/custom-lists']);
  });
});

describe('build di produzione senza messaggi di console', () => {
  it('vite.config: solo con "vite build" si tolgono log, info, debug, warn e trace; gli errori restano', () => {
    const conf = readFileSync('vite.config.js', 'utf8').replace(/\r\n/g, '\n');
    expect(conf).toContain("export default defineConfig(({ command }) => ({");
    expect(conf).toContain("esbuild: command === 'build'");
    expect(conf).toContain("{ pure: ['console.log', 'console.info', 'console.debug', 'console.warn', 'console.trace'] }");
    expect(conf).not.toContain("'console.error'");
  });
});
