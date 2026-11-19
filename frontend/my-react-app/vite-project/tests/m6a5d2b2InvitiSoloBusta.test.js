// tests/m6a5d2b2InvitiSoloBusta.test.js  [palacan-m6a5d2b2]
//
// Gruppo privato nato con le iscrizioni: quando il server non le conosce piu' (migrazione M6a5d3, rotta chiusa) e
// rifiuta l'invito, l'invito parte solo in busta e la chat si segna "senza iscrizioni" (i prossimi vanno subito in busta).
// Un rifiuto per altri motivi resta un errore.
import { describe, it, expect, vi, beforeEach } from 'vitest';

const finti = vi.hoisted(() => ({ senza: new Set(), private: new Set(), buste: [], server: null }));
vi.mock('../src/apiService', () => ({ inviteUserToRoom: vi.fn(async () => finti.server()) }));
vi.mock('../src/utils/nomiStanze', () => ({ nomeLocale: () => null, imparaNomeStanza: () => {}, utenteCorrenteNomi: () => 'ada' }));
vi.mock('../src/utils/busteSigillate', () => ({
  sigilla: vi.fn(), apriSigillo: vi.fn(), chiaviBustaDi: vi.fn(async () => null), dimenticaBustaDi: vi.fn(),
  bustaInAttesaDiFirma: () => false,
  inviaInvitoSigillato: vi.fn(async (io, token, a) => { finti.buste.push([io, a.destinatario, a.stanza]); return true; }),
}));
vi.mock('../src/utils/invitiPrivati', () => ({ registraInvitoMandato: vi.fn(async () => true) }));
vi.mock('../src/utils/elencoStanze', () => ({
  senzaIscrizioni: async (id) => finti.senza.has(id),
  privataNota: async (id) => finti.private.has(id),
  segnaSenzaIscrizioni: async (id) => { finti.senza.add(id); return true; },
}));

import { invitaConNome } from '../src/utils/nomiInviti';
import * as api from '../src/apiService';

const ID = '11111111-2222-4333-8444-777777777777';
const errore = (status) => Object.assign(new Error('no'), { status });

describe('M6a5d2b2 - inviti solo in busta quando il server non conosce le iscrizioni', () => {
  beforeEach(() => {
    finti.senza.clear(); finti.private.clear(); finti.buste.length = 0; api.inviteUserToRoom.mockClear();
  });

  it('server che rifiuta (403/410) un gruppo privato: busta, e da li\' solo busta', async () => {
    finti.private.add(ID);
    finti.server = () => { throw errore(403); };
    expect(await invitaConNome(ID, 'bea', 't')).toEqual({ ok: true });
    expect(finti.senza.has(ID)).toBe(true);
    expect(finti.buste.at(-1)).toEqual(['ada', 'bea', ID]);
    api.inviteUserToRoom.mockClear();
    await invitaConNome(ID, 'carlo', 't');
    expect(api.inviteUserToRoom).not.toHaveBeenCalled();  // gia' senza iscrizioni: niente server
    finti.senza.clear();
    finti.server = () => { throw errore(410); };
    expect(await invitaConNome(ID, 'dora', 't')).toEqual({ ok: true });
  });

  it('altri errori, o chat non privata: l\'errore resta', async () => {
    finti.private.add(ID);
    finti.server = () => { throw errore(404); };  // es. utente inesistente
    await expect(invitaConNome(ID, 'nessuno', 't')).rejects.toThrow('no');
    finti.private.clear();
    finti.server = () => { throw errore(403); };  // chat aziendale
    await expect(invitaConNome(ID, 'bea', 't')).rejects.toThrow('no');
    expect(finti.senza.size).toBe(0);
  });

  it('server che accetta: come prima (invito del server e busta)', async () => {
    finti.private.add(ID);
    finti.server = () => ({ message: 'Invito inviato' });
    expect(await invitaConNome(ID, 'bea', 't')).toEqual({ message: 'Invito inviato' });
    expect(finti.senza.size).toBe(0);
  });
});
