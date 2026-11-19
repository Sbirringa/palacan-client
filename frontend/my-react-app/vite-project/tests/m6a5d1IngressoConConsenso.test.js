// tests/m6a5d1IngressoConConsenso.test.js  [palacan-m6a5d1]
//
// Blocco M, fase M6a5d1 (prima del taglio, in parallelo alle iscrizioni del server):
//   - un segreto di stanza non ancora confermato (invito in busta, segreto nuovo dopo un'uscita) si conferma con la
//     scheda della chat chiesta con il SUO gettone: il server risponde solo al verificatore attuale;
//   - un gruppo privato nasce con il segreto e con il primo stato firmato (si puo' invitare senza iscrizioni);
//   - chi accetta un invito lo dice con una busta sigillata a chi l'ha invitato, che solo allora lo mette nello stato
//     firmato: nessuno entra (e riceve chiavi) senza invito e senza aver accettato.
import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';

const finti = vi.hoisted(() => ({ scheda: null }));
vi.mock('../src/apiService', async (originale) => ({
  ...(await originale()),
  getSchedaStanza: async (roomId, gettone) => finti.scheda(roomId, gettone),
}));
vi.mock('../src/utils/firmaAutore', async (originale) => ({
  ...(await originale()),
  chiaveFirmaPerQuestoAccount: async () => true,
  improntePqFirmaPerChiave: () => [],
}));
vi.mock('../src/utils/firmaPq', async (originale) => ({
  ...(await originale()),
  firmaIbrida: () => null,
  firmaIbridaPronta: () => false,
}));

import { _usaArchivio, leggiDato } from '../src/utils/cronologiaLocale';
import { impostaUtenteNomi, dimenticaNomi } from '../src/utils/nomiStanze';
import {
  impostaUtenteSegreti, dimenticaSegreti, imparaSegretoStanza, segretoConfermato, verificatoreDa, gettoneDa,
  nuovoSegretoStanza, confermaSegreto, riprovaCandidato, generaSegretoStanza,
} from '../src/utils/segretiStanze';
import {
  registraInvitoPrivato, accettaInvitoPrivato, dimenticaInvitiPrivati, registraInvitoMandato, ammettiIngresso,
  dimenticaInvitiMandati, VOCE_MANDATI,
} from '../src/utils/invitiPrivati';
import { impostaFirmaStato, statoInizialeGruppo, aggiungiAStatoGruppo, dimenticaStati, statoConosciuto } from '../src/utils/statoGruppo';

const STANZA = '77777777-7777-4777-8777-777777777777';
const aspetta = () => new Promise((ok) => setTimeout(ok, 30));

function archivioPerUtente() {
  const utenti = new Map();
  return (u) => {
    if (!utenti.has(u)) utenti.set(u, { stanze: new Map(), chiavi: new Map() });
    const d = utenti.get(u);
    return { leggi: async (s, k) => d[s].get(k), scrivi: async (s, k, v) => { d[s].set(k, v); }, cancella: async () => true };
  };
}

// scheda che risponde solo al gettone del verificatore indicato (come il server)
async function schedaPer(...segreti) {
  const validi = new Map();
  for (const s of segreti) validi.set(await gettoneDa(s), await verificatoreDa(s));
  return async (roomId, gettone) => {
    if (!validi.has(gettone)) { const e = new Error('403'); e.status = 403; throw e; }
    return { id: roomId, verificatore_accesso: validi.get(gettone) };
  };
}

// server dello stato in memoria e firme finte (la firma vera e' provata altrove)
function serverStato() {
  const s = { stato: null, versione: 0, scritture: 0 };
  return {
    s,
    leggi: async () => ({ stato: s.stato, versione: s.versione }),
    scrivi: async (_r, _g, blob, versioneAttuale) => {
      if (versioneAttuale !== s.versione) throw new Error('409');
      s.stato = blob; s.versione += 1; s.scritture += 1;
    },
    verifica: () => true,
    chiavePubblicata: async () => true,
    ibrido: () => 'ammessa',
    ruota: async () => false,
  };
}
const firma = (io) => ({ io, firmatore: () => `firma-${io}`, miaChiave: `chiave-${io}` });

beforeAll(() => {
  if (!globalThis.crypto || !globalThis.crypto.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
});
beforeEach(async () => {
  _usaArchivio(archivioPerUtente());
  dimenticaSegreti();
  dimenticaNomi();
  dimenticaInvitiPrivati();
  dimenticaInvitiMandati();
  dimenticaStati();
  impostaFirmaStato(null);
  finti.scheda = async () => { const e = new Error('403'); e.status = 403; throw e; };
  await impostaUtenteNomi('alice');
  await impostaUtenteSegreti('alice');
});

describe('M6a5d1 - segreto confermato con la scheda (senza elenco del server)', () => {
  it('segreto arrivato in busta per una chat che il server non elenca: confermato dal suo gettone', async () => {
    const segreto = nuovoSegretoStanza();
    finti.scheda = await schedaPer(segreto);
    await imparaSegretoStanza(STANZA, segreto);
    await aspetta();
    expect(segretoConfermato(STANZA)).toBe(segreto);
  });

  it('segreto con un verificatore che non e\' quello del server: non si conferma', async () => {
    const segreto = nuovoSegretoStanza();
    const altro = nuovoSegretoStanza();
    finti.scheda = async (roomId) => ({ id: roomId, verificatore_accesso: await verificatoreDa(altro) });
    await imparaSegretoStanza(STANZA, segreto);
    await aspetta();
    expect(segretoConfermato(STANZA)).toBe(null);
  });

  it('segreto nuovo dopo un\'uscita: vale appena il server accetta il suo gettone (anche riprovando dopo)', async () => {
    const vecchio = nuovoSegretoStanza();
    confermaSegreto(STANZA, vecchio, await verificatoreDa(vecchio));
    const nuovo = nuovoSegretoStanza();
    await imparaSegretoStanza(STANZA, nuovo);  // il server non ha ancora cambiato: 403
    await aspetta();
    expect(segretoConfermato(STANZA)).toBe(vecchio);
    finti.scheda = await schedaPer(nuovo);  // ora il verificatore e' quello nuovo
    riprovaCandidato(STANZA);
    await aspetta();
    expect(segretoConfermato(STANZA)).toBe(nuovo);
  });

  it('gruppo nuovo: segreto generato subito e verificatore mandato al server', async () => {
    const chiamate = [];
    expect(await generaSegretoStanza(STANZA, 't', { imposta: async (id, v, t) => { chiamate.push([id, v, t]); } })).toBe(true);
    const segreto = segretoConfermato(STANZA);
    expect(chiamate).toEqual([[STANZA, await verificatoreDa(segreto), 't']]);
    expect(await generaSegretoStanza(STANZA, 't', { imposta: async () => {} })).toBe(false);  // c'e' gia'
    expect(await generaSegretoStanza('88888888-8888-4888-8888-888888888888', 't', { imposta: async () => { throw new Error('409'); } })).toBe(false);
  });
});

describe('M6a5d1 - ingresso nello stato solo con invito e consenso', () => {
  it('accettando un invito in busta si avvisa chi ha invitato (busta "palacan.ingresso")', async () => {
    const segreto = nuovoSegretoStanza();
    finti.scheda = await schedaPer(segreto);
    await registraInvitoPrivato('bob', { stanza: STANZA, segreto, nome: 'Gita' });
    const avvisi = [];
    expect(await accettaInvitoPrivato(STANZA, { token: 't', avvisaChiInvita: async (...a) => { avvisi.push(a); return true; } })).toBe(true);
    await aspetta();
    expect(avvisi).toEqual([['alice', 't', { destinatario: 'bob', stanza: STANZA }]]);
    expect(segretoConfermato(STANZA)).toBe(segreto);
  });

  it('chi ha invitato aggiunge allo stato solo chi aveva invitato davvero, una volta', async () => {
    expect(await registraInvitoMandato(STANZA, 'carol')).toBe(true);
    const aggiunte = [];
    const aggiungi = async (a) => { aggiunte.push(a); return true; };
    expect(await ammettiIngresso('mallory', { stanza: STANZA }, { token: 't', aggiungi })).toBe(false);
    expect(await ammettiIngresso('carol', { stanza: STANZA }, { token: 't', aggiungi })).toBe(true);
    expect(aggiunte).toEqual([{ roomId: STANZA, nuovo: 'carol', token: 't' }]);
    expect(await ammettiIngresso('carol', { stanza: STANZA }, { token: 't', aggiungi })).toBe(false);  // gia' usato
    const salvati = await leggiDato('alice', VOCE_MANDATI);
    expect(salvati && salvati[STANZA]).toBeFalsy();
  });

  it('stato: nasce con il creatore; si aggiunge chi ha accettato; chi non e\' nello stato non aggiunge nessuno', async () => {
    const segreto = nuovoSegretoStanza();
    confermaSegreto(STANZA, segreto, await verificatoreDa(segreto));
    const srv = serverStato();
    impostaFirmaStato(() => firma('alice'));
    expect(await statoInizialeGruppo({ roomId: STANZA, token: 't', ...srv })).toBe(true);
    expect(statoConosciuto(STANZA)).toMatchObject({ versione: 1, creatore: 'alice', membri: ['alice'] });
    expect(await statoInizialeGruppo({ roomId: STANZA, token: 't', ...srv })).toBe(true);
    expect(srv.s.scritture).toBe(1);  // lo stato c'era gia': non si riscrive
    expect(await aggiungiAStatoGruppo({ roomId: STANZA, nuovo: 'bob', token: 't', ...srv })).toBe(true);
    expect(statoConosciuto(STANZA)).toMatchObject({ versione: 2, membri: ['alice', 'bob'], ingressi: { alice: 1, bob: 2 } });
    expect(await aggiungiAStatoGruppo({ roomId: STANZA, nuovo: 'bob', token: 't', ...srv })).toBe(true);
    expect(srv.s.scritture).toBe(2);
    impostaFirmaStato(() => firma('carol'));  // carol non e' nello stato
    expect(await aggiungiAStatoGruppo({ roomId: STANZA, nuovo: 'mallory', token: 't', ...srv })).toBe(false);
    expect(srv.s.scritture).toBe(2);
  });

  it('collegamenti: app, inviti, buste e apiService', () => {
    const app = readFileSync('src/App.jsx', 'utf8');
    expect(app).toContain("=== 'palacan.ingresso'");
    expect(app).toContain('ammettiIngresso(data.sender, data.content, { token })');
    expect(app).toContain('impostaFirmaStato(');
    expect(app).toContain('generaSegretoStanza(room.id, authTokenRef.current)');
    expect(app).toContain('statoInizialeGruppo({ roomId: room.id, token: authTokenRef.current })');
    expect(readFileSync('src/utils/nomiInviti.js', 'utf8')).toContain('registraInvitoMandato(roomId, invitato)');
    expect(readFileSync('src/utils/busteSigillate.js', 'utf8')).toContain("'palacan.ingresso'");
    const api = readFileSync('src/apiService.js', 'utf8');
    expect(api).toContain('accettaInvitoPrivato(stanza, { token })');
    expect(api).toContain('export const getSchedaStanza');
    expect(api).toContain('riprovaCandidato(id)');
  });
});
