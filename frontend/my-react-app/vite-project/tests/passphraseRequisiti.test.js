// tests/passphraseRequisiti.test.js  [palacan-ricerca_passphrase]
//
// Quando si crea la passphrase del backup, sotto i campi compare la lista delle regole che si spuntano dal vivo (come per
// la password). Le regole mostrate devono essere le stesse che BackupPinPrompt e olmService controllano davvero.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PASSPHRASE_MIN, statoPassphrase, passphraseValida } from '../src/utils/regolePassphrase';

const ok = (p, c = p) => Object.fromEntries(statoPassphrase(p, c).map((r) => [r.id, r.ok]));

describe('regole della passphrase', () => {
  it('campi vuoti: niente spuntato', () => {
    expect(ok('', '')).toEqual({ lunghezza: false, non_solo_numeri: false, non_ripetuto: false, confermata: false });
    expect(ok(undefined, undefined).confermata).toBe(false);
  });

  it('una frase lunga di sole minuscole e spazi va bene (niente maiuscole o simboli obbligatori)', () => {
    expect(passphraseValida('frase di prova e2e lunga', 'frase di prova e2e lunga')).toBe(true);
    expect(passphraseValida('frase di prova lunga abbastanza', 'frase di prova lunga abbastanza')).toBe(true);
  });

  it('ogni regola si spunta da sola', () => {
    expect(ok('corta')).toMatchObject({ lunghezza: false, non_solo_numeri: true, non_ripetuto: true, confermata: true });
    expect(ok('123456789012')).toMatchObject({ lunghezza: true, non_solo_numeri: false });
    expect(ok('aaaaaaaaaaaa')).toMatchObject({ lunghezza: true, non_ripetuto: false });
    expect(ok('frase abbastanza lunga', 'frase abbastanza lung')).toMatchObject({ lunghezza: true, confermata: false });
  });

  it('la lunghezza mostrata e\' quella vera: 12', () => {
    expect(PASSPHRASE_MIN).toBe(12);
    expect(statoPassphrase('x', 'x')[0]).toMatchObject({ labelKey: 'account.password_rule_length', params: { count: 12 } });
  });
});

describe('collegamenti', () => {
  it('le regole sono le stesse che controllano BackupPinPrompt e olmService', () => {
    const finestra = readFileSync('src/components/BackupPinPrompt.jsx', 'utf8').replace(/\r\n/g, '\n');
    expect(finestra).toContain('if (passphrase.length < 12) {');
    expect(finestra).toContain('if (/^[0-9]+$/.test(passphrase)) {');
    expect(finestra).toContain('if (/^(.)\\1+$/.test(passphrase)) {');
    const olm = readFileSync('src/olmService.js', 'utf8');
    expect(olm).toContain('if (!passphrase || passphrase.length < 12) {');
    expect(olm).toContain('if (/^[0-9]+$/.test(passphrase)) {');
    expect(olm).toContain('if (/^(.)\\1+$/.test(passphrase)) {');
  });

  it('la lista compare solo in creazione, sotto i due campi', () => {
    const finestra = readFileSync('src/components/BackupPinPrompt.jsx', 'utf8').replace(/\r\n/g, '\n');
    expect(finestra).toContain("import { statoPassphrase } from '../utils/regolePassphrase';");
    expect(finestra).toContain('{isCreate && (\n                <ul');
    expect(finestra).toContain('statoPassphrase(passphrase, confirmPassphrase).map((r) => (');
  });

  it('le frasi ci sono in tutte e 5 le lingue', () => {
    const lingue = ['it', 'en', 'de', 'es', 'fr'];
    const testi = Object.fromEntries(lingue.map((l) => [l, JSON.parse(readFileSync(`src/locales/${l}.json`, 'utf8'))]));
    for (const l of lingue) {
      for (const chiave of ['backup_rule_not_only_numbers', 'backup_rule_not_repeated', 'backup_rule_match', 'backup_rule_tip', 'password_rule_length']) {
        const frase = testi[l].account[chiave];
        expect(typeof frase === 'string' && frase.length > 5, `${l}.account.${chiave}`).toBe(true);
        if (l !== 'en' && chiave !== 'password_rule_length') expect(frase).not.toBe(testi.en.account[chiave]);
      }
      expect(testi[l].account.password_rule_length).toContain('{{count}}');
    }
  });
});
