// src/utils/nomeUtente.js  [palacan-dic7]
//
// Regola dei nomi utente NUOVI, la stessa del server (backend/routes/auth.py, NOME_UTENTE_NUOVO): lettere minuscole
// senza accenti, numeri, punto, trattino e trattino basso; il primo carattere e' una lettera o un numero; da 3 a 50
// caratteri. Niente lettere di altri alfabeti che sembrano uguali, niente spazi o caratteri invisibili.
// L'accesso con un nome gia' registrato non passa da qui.

export const NOME_UTENTE_VALIDO = /^[a-z0-9][a-z0-9._-]{2,49}$/;

// Stessa regola per l'attributo HTML pattern (i browser la leggono con il flag "v": il trattino va scritto \-).
export const SCHEMA_NOME_UTENTE_HTML = '[a-z0-9][a-z0-9._\\-]{2,49}';

export function nomeUtenteValido(nome) {
  return typeof nome === 'string' && NOME_UTENTE_VALIDO.test(nome);
}
