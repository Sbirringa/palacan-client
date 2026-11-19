// tests/m6a4CambioSegreto.test.js  [palacan-m6a4]
//
// Blocco M, fase M6a4: uscita e rimozione dai gruppi privati. Chi esce si toglie dallo stato firmato del gruppo; chi
// resta (il primo che se ne accorge) cambia il segreto di stanza: il server accetta il cambio solo con il gettone
// attuale, il segreto nuovo viaggia nella prossima chiave di stanza e chi e' uscito resta fuori.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { _usaArchivio } from '../src/utils/cronologiaLocale';
import {
  impostaUtenteSegreti, dimenticaSegreti, registraStanzaSegreto, imparaSegretoStanza, segretoConfermato, verificatoreDa,
  gettoneDa, nuovoSegretoStanza, ruotaSegretoStanza, segretoDaRinnovare,
} from '../src/utils/segretiStanze';

const STANZA = '44444444-4444-4444-4444-444444444444';
const aspetta = () => new Promise((ok) => setTimeout(ok, 20));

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
  dimenticaSegreti();
  await impostaUtenteSegreti('alice');
});

async function conSegreto() {
  const segreto = nuovoSegretoStanza();
  registraStanzaSegreto(STANZA, { is_corporate: false, verificatore_accesso: await verificatoreDa(segreto) });
  await imparaSegretoStanza(STANZA, segreto);
  await aspetta();
  expect(segretoConfermato(STANZA)).toBe(segreto);
  return segreto;
}

describe('M6a4 - cambio del segreto di stanza', () => {
  it('chi resta cambia il segreto: il server riceve il gettone vecchio e il verificatore nuovo', async () => {
    const vecchio = await conSegreto();
    const chiamate = [];
    const ok = await ruotaSegretoStanza(STANZA, { cambia: async (id, gettone, verificatore) => { chiamate.push({ id, gettone, verificatore }); return { ok: true }; } });
    expect(ok).toBe(true);
    const nuovo = segretoConfermato(STANZA);
    expect(nuovo).not.toBe(vecchio);
    expect(chiamate).toEqual([{ id: STANZA, gettone: await gettoneDa(vecchio), verificatore: await verificatoreDa(nuovo) }]);
    expect(segretoDaRinnovare(STANZA)).toBe(true);  // la prossima chiave di stanza porta il segreto nuovo a chi resta
  });

  it('server che rifiuta (un altro membro ha cambiato prima): il segreto resta quello di prima', async () => {
    const vecchio = await conSegreto();
    const ok = await ruotaSegretoStanza(STANZA, { cambia: async () => { const e = new Error('403'); e.status = 403; throw e; } });
    expect(ok).toBe(false);
    expect(segretoConfermato(STANZA)).toBe(vecchio);
  });

  it('segreto nuovo arrivato prima del verificatore nuovo: si tiene e vale appena il verificatore cambia', async () => {
    await conSegreto();
    const nuovo = nuovoSegretoStanza();
    expect(await imparaSegretoStanza(STANZA, nuovo)).toBe(false);  // c'e' gia' uno confermato: candidato
    registraStanzaSegreto(STANZA, { is_corporate: false, verificatore_accesso: await verificatoreDa(nuovo) });
    await aspetta();
    expect(segretoConfermato(STANZA)).toBe(nuovo);
  });

  it('collegamenti: uscita scritta nello stato, cambio dopo una rimozione, rotta del server', () => {
    const sg = readFileSync('src/utils/statoGruppo.js', 'utf8');
    expect(sg).toContain('export async function esciDaStatoGruppo(');
    expect(sg).toContain('ruotaSeTolti(roomId, precedente, contenuto');
    const app = readFileSync('src/App.jsx', 'utf8');
    expect(app).toContain('await esciDaStatoGruppo({');
    const api = readFileSync('src/apiService.js', 'utf8');
    expect(api).toContain('/verificatore/cambia');
  });
});
