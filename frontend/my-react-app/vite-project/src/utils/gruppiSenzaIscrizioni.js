// src/utils/gruppiSenzaIscrizioni.js  [palacan-m6a5d2a]
//
// Blocco M, fase M6a5d2a: un gruppo PRIVATO nuovo nasce senza iscrizioni sul server.
// L'app genera il segreto di stanza e manda al server solo il verificatore (POST /gruppi-senza-iscrizioni/): il server crea la
// stanza senza nome, senza creatore, senza iscritti. Il nome resta sul dispositivo (nomiStanze), la chat entra
// nell'elenco del dispositivo (elencoStanze, segnata "senza iscrizioni": gli inviti saranno solo in busta), e nasce il
// primo stato firmato con il solo creatore (statoGruppo). Da qui si entra con il gettone.

import * as apiService from '../apiService';
import { nuovoSegretoStanza, verificatoreDa, confermaSegreto } from './segretiStanze';
import { applicaElenco, segnaSenzaIscrizioni } from './elencoStanze';
import { imparaNomeStanza } from './nomiStanze';
import { statoInizialeGruppo } from './statoGruppo';

export async function creaGruppoSenzaIscrizioni(nome, token, dip = {}) {
  const crea = dip.crea || apiService.creaStanzaPrivata;
  const segreto = nuovoSegretoStanza();
  const verificatore = await verificatoreDa(segreto);
  const stanza = await crea(verificatore, token);
  if (!stanza || !stanza.id) throw new Error('chat non creata');
  confermaSegreto(stanza.id, segreto, verificatore);
  await applicaElenco([stanza]);
  await segnaSenzaIscrizioni(stanza.id);
  const pulito = String(nome || '').trim();
  if (pulito) imparaNomeStanza(stanza.id, pulito);
  await (dip.statoIniziale || statoInizialeGruppo)({ roomId: stanza.id, token }).catch(() => false);
  return stanza;
}
