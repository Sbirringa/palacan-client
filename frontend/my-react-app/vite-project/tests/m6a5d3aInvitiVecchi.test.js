// tests/m6a5d3aInvitiVecchi.test.js  [palacan-m6a5d3a]
//
// Un invito del server a una chat privata rimasto da prima: il server non iscrive piu' nessuno (410). L'app lo accetta
// con la busta d'invito arrivata insieme (segreto di stanza), come gli inviti nati solo in busta.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('M6a5d3a - inviti vecchi accettati con la busta', () => {
  it('collegamento: 410 dal server -> accettazione sul dispositivo', () => {
    const api = readFileSync('src/apiService.js', 'utf8');
    expect(api).toContain('if (errore && errore.status === 410 && stanza) return acceptRoomInvite(`${PREFISSO_PRIVATO}${stanza}`, token);');
  });
});
