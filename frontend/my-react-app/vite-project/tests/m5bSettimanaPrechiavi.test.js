// tests/m5bSettimanaPrechiavi.test.js  [palacan-m5b]
//
// Blocco M, fase M5b: la data firmata delle chiavi ML-KEM e' solo la SETTIMANA di creazione (multiplo di 7 giorni dal
// 1 gennaio 1970). Il server non sa piu' quando il dispositivo era acceso; chi scrive rifiuta ancora le chiavi vecchie
// (28 giorni dalla settimana). L'ora esatta resta solo sul dispositivo, per i rinnovi. Crittografia VERA (WASM).
import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { webcrypto } from 'node:crypto';
import Olm from '../src/crypto/olm.js';
import { _usaArchivio, cifraConDispositivo } from '../src/utils/chiaveDispositivo';
import {
  assicuraChiaviPq, testoFirmaPq, prechiaviDaDatare, settimanaDi, SETTIMANA_MS, CHIAVE_ARCHIVIO_PQ, LOTTO, MAX_SERVER,
} from '../src/utils/chiaviPq';
import { chiudiPerDispositivo, _prechiaviSoloTest, ETA_MAX_PRECHIAVE_MS, TIPO_BUSTA } from '../src/utils/bustePq';

const GIORNO = 24 * 3600 * 1000;
const T = 1_794_160_000_000;  // 8 novembre 2026, a meta' di una settimana

beforeAll(async () => {
  if (!globalThis.crypto || !globalThis.crypto.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
  await Olm.init();
});
afterAll(() => _prechiaviSoloTest({ fineV1: Infinity, controlloEta: false }));

function archivioInMemoria() {
  const m = new Map();
  return () => ({
    leggi: async (v) => m.get(v),
    prendiOCrea: async (v, nuovo) => {
      if (!m.has(v)) m.set(v, nuovo);
      return m.get(v);
    },
  });
}

function serverFinto() {
  const s = { una: [], riserva: null, caricamenti: [] };
  s.api = {
    getPqCount: async () => ({ una: s.una.length, riserva: Boolean(s.riserva) }),
    uploadPqKeys: async ({ una, riserva, sostituisci }) => {
      s.caricamenti.push({ quante: una.length, sostituisci: Boolean(sostituisci), riserva: Boolean(riserva) });
      if (sostituisci) s.una = [];
      s.una.push(...una.slice(0, MAX_SERVER - s.una.length));
      if (riserva) s.riserva = riserva;
    },
  };
  return s;
}

let conto;
let ed;
const firma = (testo) => conto.sign(testo);
function regge(messaggio, f) {
  const u = new Olm.Utility();
  try {
    u.ed25519_verify(ed, messaggio, f);
    return true;
  } catch (_) {
    return false;
  } finally {
    u.free();
  }
}

const CHIAVE_DI_STANZA = JSON.stringify({ type: 'm.room_key', content: { room_id: 'r', session_id: 's', session_key: 'k' } });
function chiudi(voce, ora) {
  const chiaviPq = new Map([['C-bob', { ...voce, device_id: 'D1', identity_key: 'C-bob' }]]);
  return chiudiPerDispositivo({ payload: CHIAVE_DI_STANZA, io: 'alice', curvaMia: 'C-alice', destinatario: 'bob', curvaDest: 'C-bob', chiaviPq, ora: () => ora });
}

describe('M5b - chiavi ML-KEM datate solo con la settimana', () => {
  beforeEach(() => {
    localStorage.clear();
    _usaArchivio(archivioInMemoria());
    _prechiaviSoloTest({ fineV1: Infinity, controlloEta: true });
    conto = new Olm.Account();
    conto.create();
    ed = JSON.parse(conto.identity_keys()).ed25519;
  });

  it('settimanaDi: multiplo di 7 giorni, mai dopo l\'istante, al massimo 7 giorni prima', () => {
    for (const t of [0, 1, T, T + 3 * GIORNO, SETTIMANA_MS * 2966, SETTIMANA_MS * 2966 - 1]) {
      const w = settimanaDi(t);
      expect(w % SETTIMANA_MS).toBe(0);
      expect(w).toBeLessThanOrEqual(t);
      expect(t - w).toBeLessThan(SETTIMANA_MS);
    }
  });

  it('il server riceve solo la settimana, firmata; l\'ora esatta non esce dal dispositivo', async () => {
    const s = serverFinto();
    await assicuraChiaviPq({ io: 'bob', token: 't', dispositivo: 'D1', firma, api: s.api, ora: () => T });
    for (const [k, tipo] of [...s.una.slice(0, 3).map((x) => [x, 'una']), [s.riserva, 'riserva']]) {
      expect(k.creata).toBe(settimanaDi(T));
      expect(k.creata).not.toBe(T);
      expect(regge(testoFirmaPq('bob', 'D1', k.key_id, tipo, k.chiave, k.creata), k.firma)).toBe(true);
      expect(regge(testoFirmaPq('bob', 'D1', k.key_id, tipo, k.chiave, T), k.firma)).toBe(false);
    }
    expect(JSON.stringify(s)).not.toContain(String(T));
  });

  it('chi scrive: fino a 28 giorni dalla settimana si', async () => {
    const s = serverFinto();
    await assicuraChiaviPq({ io: 'bob', token: 't', dispositivo: 'D1', firma, api: s.api, ora: () => T });
    const voce = { ...s.una[0], tipo: 'una' };
    expect(ETA_MAX_PRECHIAVE_MS).toBe(28 * GIORNO);
    expect(JSON.parse(chiudi(voce, voce.creata + 27 * GIORNO)).type).toBe(TIPO_BUSTA);
    expect(() => chiudi(voce, voce.creata + 29 * GIORNO)).toThrow(/troppo vecchia/);
  });

  it('archivio datato prima di M5b (ora esatta sul server): si ripubblica tutto una volta, con la settimana', async () => {
    const dati = {
      una: { vecchia: { seme: Olm.pq_nuovo_seme(), creata: T - GIORNO } },
      riserve: { r0: { seme: Olm.pq_nuovo_seme(), creata: T - GIORNO } },
      riservaAttuale: 'r0', ibride: null, ibrideV2: null, rinnovoUna: T - GIORNO, datate: true,
    };
    expect(prechiaviDaDatare(dati)).toBe(true);
    localStorage.setItem(CHIAVE_ARCHIVIO_PQ('bob'), await cifraConDispositivo(JSON.stringify(dati), 'palacan-pq-semi:bob'));
    const s = serverFinto();
    s.una = [{ key_id: 'vecchia', chiave: 'x', firma: 'y', creata: T - GIORNO }];
    s.riserva = { key_id: 'r0', chiave: 'x', firma: 'y', creata: T - GIORNO };
    await assicuraChiaviPq({ io: 'bob', token: 't', dispositivo: 'D1', firma, api: s.api, ora: () => T });
    expect(s.caricamenti).toEqual([{ quante: LOTTO, sostituisci: true, riserva: true }]);
    expect(s.una.every((k) => k.creata === settimanaDi(T))).toBe(true);
    expect(s.riserva.creata).toBe(settimanaDi(T));
    await assicuraChiaviPq({ io: 'bob', token: 't', dispositivo: 'D1', firma, api: s.api, ora: () => T + GIORNO });
    expect(s.caricamenti).toHaveLength(1);
  });
});
