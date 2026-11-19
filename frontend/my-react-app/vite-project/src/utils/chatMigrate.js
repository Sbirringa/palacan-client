// src/utils/chatMigrate.js  [palacan-m6a5d3b]
//
// Blocco M, fase M6a5d3b: busta di migrazione. Quando il server toglie le iscrizioni delle chat private, a chi non ha
// aperto l'app nel periodo di transizione manda una busta sigillata con la sua chiave busta: dentro c'e' l'elenco delle
// sue chat private di prima (solo identificativi, tipo e, per le chat dirette, con chi; nessun segreto). L'app le
// ricorda sul dispositivo, come se le avesse viste nell'elenco del server. Il segreto di ciascuna chat arriva da un
// altro membro con la prossima chiave di stanza (come succede gia'): da li' la chat si apre con il gettone.
// La busta non ha un mittente verificabile (la scrive il server): al massimo potrebbe aggiungere identificativi di chat
// che, senza segreto, non si aprono.
import { applicaElenco, segnaSenzaIscrizioni, segnaCon } from './elencoStanze';

export async function ricordaChatMigrate(stanze) {
  if (!Array.isArray(stanze) || !stanze.length) return 0;
  await applicaElenco(stanze.map((s) => ({ id: s.id, room_kind: s.tipo, workspace_id: null, is_corporate: false })));
  let ricordate = 0;
  for (const s of stanze) {
    if (await segnaSenzaIscrizioni(s.id).catch(() => false)) ricordate += 1;
    if (s.con) segnaCon(s.id, s.con);
  }
  try {
    window.dispatchEvent(new CustomEvent('palacan:stanze-cambiate'));
  } catch (_) {
    /* ambiente senza window (prove) */
  }
  console.log(`📦 [M6a5d3b] busta di migrazione: ${ricordate} chat private ricordate sul dispositivo`);
  return ricordate;
}
