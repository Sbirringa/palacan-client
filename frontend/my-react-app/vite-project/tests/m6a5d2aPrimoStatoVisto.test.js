// tests/m6a5d2aPrimoStatoVisto.test.js  [palacan-m6a5d2a]
//
// Correzione di M6a5d2a (CI #135): chi legge lo stato firmato di un gruppo per la PRIMA volta (appena entrato, o dopo
// aver ricaricato la pagina) non conosce la storia: le versioni d'ingresso dei membri devono solo stare nei limiti.
// Lo stato di nascita (versione 1) resta con la regola severa; con uno stato precedente valgono le regole di sempre.
import { describe, it, expect } from 'vitest';
import { transizioneValida } from '../src/utils/statoGruppo';

const S = 'stanza-1';
const stato = (versione, membri, ingressi, extra = {}) => ({ v: 1, stanza: S, versione, membri, creatore: 'alice', autore: 'alice', ...(ingressi === undefined ? {} : { ingressi }), ...extra });

describe('M6a5d2a - primo stato visto da questo dispositivo', () => {
  it('stato successivo visto per la prima volta: valgono solo i limiti delle versioni d\'ingresso', () => {
    expect(transizioneValida(null, stato(2, ['alice', 'bob'], { alice: 1, bob: 2 }), S)).toBe(true);
    expect(transizioneValida(null, stato(5, ['alice', 'bob', 'carol'], { alice: 0, bob: 3, carol: 5 }), S)).toBe(true);
    expect(transizioneValida(null, stato(2, ['alice', 'bob'], { alice: 1, bob: 3 }), S)).toBe(false);  // oltre la versione
    expect(transizioneValida(null, stato(2, ['alice', 'bob'], { alice: -1, bob: 2 }), S)).toBe(false);
    expect(transizioneValida(null, stato(2, ['alice', 'bob'], { alice: 1 }), S)).toBe(false);  // bob senza ingresso
    expect(transizioneValida(null, stato(2, ['alice'], { alice: 1, estraneo: 2 }), S)).toBe(false);
    expect(transizioneValida(null, stato(2, ['bob'], { bob: 2 }, { autore: 'mallory' }), S)).toBe(false);  // autore fuori
  });

  it('stato di nascita: tutti alla versione 1, come prima', () => {
    expect(transizioneValida(null, stato(1, ['alice', 'bob'], { alice: 1, bob: 1 }), S)).toBe(true);
    expect(transizioneValida(null, stato(1, ['alice', 'bob'], { alice: 1, bob: 0 }), S)).toBe(false);
  });

  it('con uno stato precedente le regole restano quelle di sempre', () => {
    const p = stato(3, ['alice', 'bob'], { alice: 1, bob: 2 });
    expect(transizioneValida(p, stato(4, ['alice', 'bob', 'carol'], { alice: 1, bob: 2, carol: 4 }), S)).toBe(true);
    expect(transizioneValida(p, stato(4, ['alice', 'bob', 'carol'], { alice: 1, bob: 2, carol: 1 }), S)).toBe(false);
    expect(transizioneValida(p, stato(4, ['alice', 'bob'], { alice: 1, bob: 1 }), S)).toBe(false);
  });
});
