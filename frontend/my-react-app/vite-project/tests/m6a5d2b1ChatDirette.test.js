// tests/m6a5d2b1ChatDirette.test.js  [palacan-m6a5d2b1]
//
// Chat dirette Free create dall'app: si riusa quella che c'e'; altrimenti stanza "diretta" senza iscrizioni, stato
// firmato con entrambi e invito in busta (ripetuto se non parte). Chi riceve accetta da solo solo una chat DIRETTA da un
// CONTATTO.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';

vi.mock('../src/apiService', () => ({}));
vi.mock('../src/utils/statoGruppo', () => ({ statoInizialeGruppo: vi.fn(), aggiungiAStatoGruppo: vi.fn() }));
vi.mock('../src/utils/busteSigillate', () => ({ inviaInvitoSigillato: vi.fn() }));
vi.mock('../src/utils/nomiInviti', () => ({ riprovaBustaInvito: vi.fn() }));

import { creaChatDiretta, accettaDirettaSeContatto, chatDirettaCon } from '../src/utils/chatDirette';

const ID = '11111111-2222-4333-8444-555555555555';
const base = (extra = {}) => {
  const fatto = [];
  return {
    fatto,
    dip: {
      io: () => 'bea',
      elenco: async () => [],
      crea: async (verificatore, token, opzioni) => { fatto.push(['crea', verificatore.length, opzioni]); return { id: ID, room_kind: 'direct' }; },
      statoIniziale: async (a) => { fatto.push(['stato', a.roomId]); return true; },
      aggiungi: async (a) => { fatto.push(['aggiungi', a.roomId, a.nuovo]); return true; },
      invia: async (io, token, a) => { fatto.push(['invia', io, a.destinatario, a.stanza]); return true; },
      riprova: (stanza, chi) => { fatto.push(['riprova', stanza, chi]); },
      ...extra,
    },
  };
};

describe('M6a5d2b1 - chat dirette create dall\'app', () => {
  it('nuova: stanza diretta senza iscrizioni, entrambi nello stato firmato, invito in busta', async () => {
    const { fatto, dip } = base();
    const chat = await creaChatDiretta('ada', 't', dip);
    expect(chat.id).toBe(ID);
    expect(chat.participant_usernames).toEqual(['ada']);
    expect(fatto).toEqual([
      ['crea', 64, { diretta: true }],
      ['stato', ID],
      ['aggiungi', ID, 'ada'],
      ['invia', 'bea', 'ada', ID],
    ]);
  });

  it('busta non partita: si riprova da sola; chat gia\' esistente: nessuna nuova', async () => {
    const { fatto, dip } = base({ invia: async () => false });
    await creaChatDiretta('ada', 't', dip);
    expect(fatto.at(-1)).toEqual(['riprova', ID, 'ada']);
    const vecchia = { id: 'v', room_kind: 'direct', participant_usernames: ['ada'] };
    const altro = base({ elenco: async () => [{ id: 'g', room_kind: 'consumer', participant_usernames: ['ada'] }, vecchia] });
    expect(await creaChatDiretta('ada', 't', altro.dip)).toBe(vecchia);
    expect(altro.fatto).toEqual([]);
    expect(await chatDirettaCon('carlo', 't', altro.dip)).toBe(null);
    expect(await creaChatDiretta('bea', 't', base().dip)).toBe(null);  // con se stessi: niente
  });

  it('chi riceve: accetta da solo solo una chat diretta da un contatto', async () => {
    const accettate = [];
    const dip = {
      scheda: async () => ({ id: ID, room_kind: 'direct' }),
      contatti: async () => [{ username: 'bea' }],
      accetta: async (id) => { accettate.push(id); },
    };
    const busta = { stanza: ID, segreto: btoa('x'.repeat(32)) };
    expect(await accettaDirettaSeContatto('bea', busta, 't', dip)).toBe(true);
    expect(accettate).toEqual([`privato:${ID}`]);
    expect(await accettaDirettaSeContatto('estraneo', busta, 't', dip)).toBe(false);
    expect(await accettaDirettaSeContatto('bea', busta, 't', { ...dip, scheda: async () => ({ room_kind: 'consumer' }) })).toBe(false);
    expect(await accettaDirettaSeContatto('bea', { stanza: 'x', segreto: 's' }, 't', dip)).toBe(false);
    expect(accettate).toHaveLength(1);
  });

  it('collegamenti: app, apiService e Dashboard', () => {
    const app = readFileSync('src/App.jsx', 'utf8');
    expect(app).toContain('accettaDirettaSeContatto(data.sender, data.content, token).catch(() => false);');
    const api = readFileSync('src/apiService.js', 'utf8');
    expect(api.split('creaChatDiretta(').length - 1).toBeGreaterThanOrEqual(3);
    expect(api).toContain("JSON.stringify(diretta ? { verificatore, diretta: true } : { verificatore })");
    expect(readFileSync('src/pages/Dashboard.jsx', 'utf8')).toContain('(creata && String(x?.id) === String(creata.id))');
  });
});
