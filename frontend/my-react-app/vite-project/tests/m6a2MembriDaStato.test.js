// tests/m6a2MembriDaStato.test.js  [palacan-m6a2]
//
// Blocco M, fase M6a2: versione d'ingresso di ogni membro nello stato cifrato e firmato del gruppo, e versioni dei
// membri delle chat private prese dallo stato (non dalle iscrizioni del server).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { transizioneValida, ingressiValidi, prossimiIngressi } from '../src/utils/statoGruppo';
import { applicaStatoAiMembri, BASE_VERSIONI_STATO as B } from '../src/utils/membriDaStato';

const S = 'stanza-1';
const stato = (versione, membri, ingressi, extra = {}) => ({ v: 1, stanza: S, versione, membri, creatore: 'alice', autore: 'alice', ...(ingressi === undefined ? {} : { ingressi }), ...extra });

describe('M6a2 - ingressi nello stato del gruppo', () => {
  it('primo stato: tutti entrano alla versione 1', () => {
    expect(transizioneValida(null, stato(1, ['alice', 'bob'], { alice: 1, bob: 1 }), S)).toBe(true);
    expect(transizioneValida(null, stato(1, ['alice', 'bob'], { alice: 1, bob: 0 }), S)).toBe(false);
    expect(prossimiIngressi(null, ['bob', 'alice'], 1)).toEqual({ alice: 1, bob: 1 });
  });

  it('chi entra prende la versione nuova, chi c\'era tiene la sua', () => {
    const p = stato(3, ['alice', 'bob'], { alice: 1, bob: 2 });
    expect(transizioneValida(p, stato(4, ['alice', 'bob', 'carol'], { alice: 1, bob: 2, carol: 4 }), S)).toBe(true);
    expect(transizioneValida(p, stato(4, ['alice', 'bob', 'carol'], { alice: 1, bob: 2, carol: 1 }), S)).toBe(false);  // nuovo spacciato per vecchio
    expect(transizioneValida(p, stato(4, ['alice', 'bob'], { alice: 1, bob: 1 }), S)).toBe(false);  // ingresso di bob anticipato
    expect(prossimiIngressi(p, ['alice', 'bob', 'carol'], 4)).toEqual({ alice: 1, bob: 2, carol: 4 });
  });

  it('niente downgrade: uno stato con gli ingressi non li perde', () => {
    const p = stato(3, ['alice', 'bob'], { alice: 1, bob: 2 });
    expect(transizioneValida(p, stato(4, ['alice', 'bob'], undefined), S)).toBe(false);
  });

  it('stato di prima, senza ingressi: chi c\'era prende 0 (o una versione passata), chi entra la nuova', () => {
    const p = stato(5, ['alice', 'bob'], undefined);
    expect(transizioneValida(p, stato(6, ['alice', 'bob'], { alice: 0, bob: 0 }), S)).toBe(true);
    expect(transizioneValida(p, stato(6, ['alice', 'bob', 'dan'], { alice: 0, bob: 0, dan: 6 }), S)).toBe(true);
    expect(transizioneValida(p, stato(6, ['alice', 'bob'], { alice: 0, bob: 6 }), S)).toBe(false);
    expect(prossimiIngressi(p, ['alice', 'bob', 'dan'], 6)).toEqual({ alice: 0, bob: 0, dan: 6 });
    expect(ingressiValidi(p, stato(6, ['alice'], { alice: 0, estraneo: 1 }))).toBe(false);
  });
});

describe('M6a2 - versioni dei membri dallo stato', () => {
  const dalServer = () => {
    const u = [{ id: '1', username: 'alice', ingresso_versione: 3 }, { id: '2', username: 'bob', ingresso_versione: 4 }, { id: '3', username: 'carol', ingresso_versione: 9 }];
    u.membershipVersion = 9;
    u.creatore = 'alice';
    u.dispositivi = ['d1'];
    return u;
  };

  it('stato valido con me dentro: versioni dallo stato, chi non c\'e\' nello stato entra dopo', () => {
    const u = applicaStatoAiMembri(dalServer(), stato(7, ['alice', 'bob'], { alice: 1, bob: 5 }), 'alice');
    expect(u.membershipVersion).toBe(B + 7);
    expect(u.versioneServer).toBe(9);
    expect(u.map((x) => x.ingresso_versione)).toEqual([B + 1, B + 5, B + 8]);
    expect(u.creatore).toBe('alice');
    expect(u.dispositivi).toEqual(['d1']);
    expect(u.map((x) => x.id)).toEqual(['1', '2', '3']);
  });

  it('senza stato, senza ingressi o senza di me: come il server', () => {
    const s = dalServer();
    expect(applicaStatoAiMembri(s, null, 'alice')).toBe(s);
    expect(applicaStatoAiMembri(s, stato(7, ['alice'], undefined), 'alice')).toBe(s);
    expect(applicaStatoAiMembri(s, stato(7, ['bob'], { bob: 1 }), 'alice')).toBe(s);
  });

  it('le chiavi nate prima del passaggio (versione del server) non vanno a nessuno', () => {
    const u = applicaStatoAiMembri(dalServer(), stato(1, ['alice', 'bob'], { alice: 0, bob: 0 }), 'alice');
    expect(Math.min(...u.map((x) => x.ingresso_versione))).toBeGreaterThan(9);
  });

  it('collegamenti: getRoomUsers e ensureRoomKeyShared', () => {
    const api = readFileSync('src/apiService.js', 'utf8');
    expect(api).toContain('applicaStatoAiMembri(users, statoConosciuto(safeRoomId), utenteCorrenteNomi())');
    expect(api).toContain("'/keys/dispositivi-attivi'");
    const app = readFileSync('src/App.jsx', 'utf8');
    expect(app).toContain('palacan_versione_server_');
    const sg = readFileSync('src/utils/statoGruppo.js', 'utf8');
    expect(sg).toContain('contenuto.ingressi = prossimiIngressi(');
  });
});
