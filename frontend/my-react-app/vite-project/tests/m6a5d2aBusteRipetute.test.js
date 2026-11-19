// tests/m6a5d2aBusteRipetute.test.js  [palacan-m6a5d2a]
//
// Blocco M, fase M6a5d2a (correzione dopo le prove end-to-end): nei gruppi senza iscrizioni l'invito e l'avviso
// d'ingresso viaggiano solo in busta. Una busta puo' non partire (chiavi dell'invitato appena create, non ancora
// firmate; WebSocket che cambia stanza): si ripete da sola, finche' arriva.
import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { _usaArchivio } from '../src/utils/cronologiaLocale';
import { impostaUtenteNomi, dimenticaNomi } from '../src/utils/nomiStanze';
import { impostaUtenteSegreti, dimenticaSegreti, nuovoSegretoStanza } from '../src/utils/segretiStanze';
import { registraInvitoPrivato, accettaInvitoPrivato, dimenticaInvitiPrivati, ripetiIngresso, ingressoConfermato } from '../src/utils/invitiPrivati';
import { riprovaBustaInvito } from '../src/utils/nomiInviti';

const STANZA = '12121212-1212-4212-8212-121212121212';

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
  dimenticaNomi();
  dimenticaSegreti();
  dimenticaInvitiPrivati();
  await impostaUtenteNomi('alice');
  await impostaUtenteSegreti('alice');
});

describe('M6a5d2a - buste che si ripetono da sole', () => {
  it('invito: se la busta non parte si riprova, e ci si ferma appena parte', async () => {
    const tentativi = [];
    let esiti = [false, false, true, true];
    riprovaBustaInvito(STANZA, 'bob', 't', { attese: [1, 1, 1, 1, 1], invia: async (...a) => { tentativi.push(a); return esiti.shift(); } });
    await new Promise((ok) => setTimeout(ok, 60));
    expect(tentativi.length).toBe(3);
    expect(tentativi[0][2]).toEqual({ destinatario: 'bob', stanza: STANZA });
    esiti = [];
    tentativi.length = 0;
    riprovaBustaInvito(STANZA, 'bob', 't', { attese: [1, 1], invia: async (...a) => { tentativi.push(a); return false; } });
    await new Promise((ok) => setTimeout(ok, 40));
    expect(tentativi.length).toBe(2);  // finiti i tentativi, basta
  });

  it('ingresso: ripetuto finche\' chi ha invitato non ci aggiunge (non piu\' di una volta ogni tre secondi)', async () => {
    await registraInvitoPrivato('bob', { stanza: STANZA, segreto: nuovoSegretoStanza(), nome: 'Gita' });
    const avvisi = [];
    const avvisa = async (...a) => { avvisi.push(a); return true; };
    await accettaInvitoPrivato(STANZA, { token: 't', avvisaChiInvita: avvisa });
    await new Promise((ok) => setTimeout(ok, 10));
    expect(avvisi.length).toBe(1);
    const ora = Date.now();
    expect(await ripetiIngresso(STANZA, 't', { avvisaChiInvita: avvisa, ora })).toBe(true);  // il primo si ripete subito
    expect(await ripetiIngresso(STANZA, 't', { avvisaChiInvita: avvisa, ora: ora + 1000 })).toBe(false);
    expect(await ripetiIngresso(STANZA, 't', { avvisaChiInvita: avvisa, ora: ora + 4000 })).toBe(true);
    expect(avvisi.map((a) => a[2])).toEqual(Array(3).fill({ destinatario: 'bob', stanza: STANZA }));
    ingressoConfermato(STANZA);
    expect(await ripetiIngresso(STANZA, 't', { avvisaChiInvita: avvisa, ora: ora + 9000 })).toBe(false);
  });

  it('collegamenti: invito che non blocca e ingresso ripetuto da chi non e\' ancora nello stato', () => {
    const inviti = readFileSync('src/utils/nomiInviti.js', 'utf8');
    expect(inviti).toContain('if (!mandata) riprovaBustaInvito(roomId, invitato, token);');
    expect(inviti).not.toContain("throw new Error('Invito non inviato, riprova')");
    const api = readFileSync('src/apiService.js', 'utf8');
    expect(api).toContain('ripetiIngresso(id, token)');
    expect(api).toContain('ingressoConfermato(id)');
    expect(api).not.toContain('} else if (stato) {\n    ripetiIngresso');
    expect(inviti).toContain('dimenticaBustaDi(invitato);');
    expect(readFileSync('src/utils/invitiPrivati.js', 'utf8')).toContain('dimenticaBustaDi(v.da);');
  });
});
