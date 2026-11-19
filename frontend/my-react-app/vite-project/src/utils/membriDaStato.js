// src/utils/membriDaStato.js  [palacan-m6a2]
//
// Blocco M, fase M6a2: per le chat private le versioni dei membri vengono dallo stato cifrato e firmato del gruppo
// (statoGruppo.js), non dalle iscrizioni del server:
//   - versione dei membri  = BASE + versione dello stato;
//   - versione d'ingresso  = BASE + ingressi[membro] dello stato (chi non c'e' ancora nello stato: dopo l'attuale);
//   - creatore             = quello dello stato.
// BASE e' molto alta: le chiavi nate PRIMA del passaggio (registrate con la versione del server, piccola) non si
// inoltrano a nessuno (chi era gia' nella chat le ha comunque); da li' in poi conta solo lo stato firmato.
// I membri sono ancora quelli del server fino a M6a4 (uscite e rimozioni scritte nello stato), poi il server non serve.

export const BASE_VERSIONI_STATO = 1_000_000_000;

export function applicaStatoAiMembri(users, stato, io) {
  if (!Array.isArray(users) || !stato || !io || !Array.isArray(stato.membri) || !stato.membri.includes(io)) return users;
  const ingressi = stato.ingressi && typeof stato.ingressi === 'object' ? stato.ingressi : null;
  if (!ingressi || !Number.isInteger(stato.versione)) return users;
  const dopo = BASE_VERSIONI_STATO + stato.versione + 1;
  const uscita = users.map((u) => {
    const nome = u && u.username;
    const v = nome ? ingressi[nome] : undefined;
    const ingresso = Number.isInteger(v) ? BASE_VERSIONI_STATO + v : dopo;
    return { ...u, ingresso_versione: ingresso, ingressoVersione: ingresso };
  });
  uscita.membershipVersion = BASE_VERSIONI_STATO + stato.versione;
  uscita.versioneServer = typeof users.membershipVersion === 'number' ? users.membershipVersion : null;
  uscita.creatore = typeof stato.creatore === 'string' ? stato.creatore : users.creatore ?? null;
  uscita.dispositivi = users.dispositivi ?? null;
  return uscita;
}
