// src/utils/regolePassphrase.js  [palacan-ricerca_passphrase]
//
// Le regole della passphrase del backup, mostrate dal vivo mentre la si crea (BackupPinPrompt, solo in creazione),
// come la lista dei requisiti della password. Sono LE STESSE che controllano BackupPinPrompt prima di salvare e
// olmService.encryptBackupBundle prima di cifrare: almeno 12 caratteri, non solo numeri, non un solo carattere ripetuto.
// Niente maiuscole o simboli obbligatori: la passphrase e' pensata come una frase lunga e facile da ricordare (conta la
// lunghezza). Se cambi una regola qui, cambiala anche in quei due punti (lo controlla tests/passphraseRequisiti.test.js).

export const PASSPHRASE_MIN = 12;

// Una riga per regola: { id, labelKey, params, ok }. "confermata" serve solo in creazione (due campi).
export function statoPassphrase(passphrase, conferma) {
  const p = typeof passphrase === 'string' ? passphrase : '';
  const c = typeof conferma === 'string' ? conferma : '';
  return [
    { id: 'lunghezza', labelKey: 'account.password_rule_length', params: { count: PASSPHRASE_MIN }, ok: p.length >= PASSPHRASE_MIN },
    { id: 'non_solo_numeri', labelKey: 'account.backup_rule_not_only_numbers', params: undefined, ok: p.length > 0 && !/^[0-9]+$/.test(p) },
    { id: 'non_ripetuto', labelKey: 'account.backup_rule_not_repeated', params: undefined, ok: p.length > 1 && !/^(.)\1+$/.test(p) },
    { id: 'confermata', labelKey: 'account.backup_rule_match', params: undefined, ok: p.length > 0 && p === c },
  ];
}

export function passphraseValida(passphrase, conferma) {
  return statoPassphrase(passphrase, conferma).every((r) => r.ok);
}
