// src/utils/statoGruppo.js
//
// Palacan - METADATI A4.2b: stato del gruppo cifrato e firmato (membri, nome, creatore).
//
// Lo stato di una chat privata e' un piccolo documento che il server conserva SENZA saperlo leggere
// (GET/PUT /rooms/{id}/stato con il gettone di stanza, A4.2a):
//   cifratura: chiave AES-GCM derivata dal segreto di stanza (HKDF-SHA256, info "palacan-stato-v1"),
//              dati autenticati "palacan-stato-v1:<stanza>" (uno stato non si puo' spostare su un'altra stanza)
//   firma:     chiave Ed25519 dell'account Olm di chi lo modifica, sul testo canonico (chiavi ordinate) di tutto
//              tranne la firma; la chiave dichiarata deve essere quella PUBBLICATA per l'autore (come le buste A2.4)
// Regole (le fa rispettare l'app di ciascun membro, non il server):
//   - rinominare e togliere altri membri: solo il creatore;  - uscire: ciascuno per se';
//   - aggiungere membri: qualunque membro;  - il creatore non cambia;  - la versione cresce sempre.
// In questo passo lo stato si costruisce IN PARALLELO: l'app lo usera' per condividere le chiavi dall'A4.4.

import Olm from '../crypto/olm.js';  // [palacan-vodozemac]
import * as apiService from '../apiService';
import { gettoneDa, segretoConfermato } from './segretiStanze';
import { ruotaSegretoStanza } from './segretiStanze';  // [palacan-m6a4]
import { imparaNomeStanza } from './nomiStanze';
import { chiaveFirmaPerQuestoAccount } from './firmaAutore';  // [palacan-n5e]
import { improntePqFirmaPerChiave } from './firmaAutore';  // [palacan-pq5c]
import { firmaIbrida, firmaIbridaPronta, verificaIbrida, chiavePqFirmaNota } from './firmaPq';  // [palacan-pq5c]

const INFO = new TextEncoder().encode('palacan-stato-v1');
const stati = new Map(); // stanza -> ultimo stato valido (in memoria; sul dispositivo dall'A4.3)

function base64(bytes) {
  let testo = '';
  for (const b of new Uint8Array(bytes)) testo += String.fromCharCode(b);
  return btoa(testo);
}

function daBase64(testo) {
  return Uint8Array.from(atob(String(testo || '')), (c) => c.charCodeAt(0));
}

// JSON con le chiavi in ordine: lo stesso contenuto da' sempre lo stesso testo da firmare.
export function canonico(valore) {
  if (Array.isArray(valore)) return `[${valore.map(canonico).join(',')}]`;
  if (valore && typeof valore === 'object') {
    return `{${Object.keys(valore).sort().map((k) => `${JSON.stringify(k)}:${canonico(valore[k])}`).join(',')}}`;
  }
  return JSON.stringify(valore === undefined ? null : valore);
}

async function chiaveStato(segreto) {
  const materiale = await crypto.subtle.importKey('raw', daBase64(segreto), 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: INFO },
    materiale, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
}

function datiAutenticati(roomId) {
  return new TextEncoder().encode(`palacan-stato-v1:${roomId}`);
}

export async function cifraStato(segreto, roomId, contenuto) {
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const cifrato = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce, additionalData: datiAutenticati(roomId) },
    await chiaveStato(segreto), new TextEncoder().encode(JSON.stringify(contenuto)),
  ));
  const uscita = new Uint8Array(12 + cifrato.length);
  uscita.set(nonce, 0);
  uscita.set(cifrato, 12);
  return base64(uscita);
}

export async function decifraStato(segreto, roomId, blob) {
  const dati = daBase64(blob);
  const chiaro = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: dati.slice(0, 12), additionalData: datiAutenticati(roomId) },
    await chiaveStato(segreto), dati.slice(12),
  );
  return JSON.parse(new TextDecoder().decode(chiaro));
}

function verificaOlm(chiave, testo, firma) {
  const utilita = new Olm.Utility();
  try {
    utilita.ed25519_verify(chiave, testo, firma);
    return true;
  } catch (_) {
    return false;
  } finally {
    utilita.free();
  }
}

function senzaFirma(contenuto) {
  const { firma, firma_pq, ...resto } = contenuto;  // [palacan-pq5c] firma_pq copre lo stesso testo della firma ed25519
  return resto;
}

// [palacan-pq5c] Stanze in cui si e' gia' visto uno stato con firma ibrida valida: da li' in poi uno stato con la sola
// ed25519 di un autore che ha una chiave ML-DSA-65 non vale piu' (niente downgrade). Sul dispositivo, per utente.
const archivioIbride = (io) => `palacan_stato_ibrido_${String(io || '').trim()}`;

function stanzeIbride(io) {
  try {
    const o = JSON.parse(localStorage.getItem(archivioIbride(io)) || '[]');
    return Array.isArray(o) ? o : [];
  } catch (_) {
    return [];
  }
}

function segnaStanzaIbrida(io, roomId) {
  if (!io) return;
  const elenco = stanzeIbride(io);
  if (elenco.includes(String(roomId))) return;
  try {
    localStorage.setItem(archivioIbride(io), JSON.stringify(elenco.concat(String(roomId)).slice(-2000)));
  } catch (_) { /* archivio pieno: si risegna al prossimo stato */ }
}

/**
 * [palacan-pq5c] Firma ibrida dello stato, per chi legge "io": 'valida' (ed25519 E ML-DSA-65 reggono), 'ammessa'
 * (autore senza chiave ML-DSA-65: come prima), 'da_aggiornare' (stato scritto prima della chiave ML-DSA-65: valido,
 * da riscrivere con la firma ibrida) o 'rifiutata' (parte ibrida falsa, chiave non ancora scaricata, o sola ed25519
 * dove si e' gia' visto uno stato ibrido).
 */
export function esitoIbridoStato({ io, contenuto, testo }) {
  const impronte = io ? improntePqFirmaPerChiave(io, contenuto.autore, contenuto.chiave_firma) : [];
  const fp = contenuto.firma_pq && typeof contenuto.firma_pq === 'object' ? contenuto.firma_pq : null;
  if (fp && impronte.includes(String(fp.q || ''))) {
    const pubblica = chiavePqFirmaNota(io, fp.q);
    if (!pubblica) return 'rifiutata'; // si riprova alla prossima sincronizzazione (la chiave si scarica da sola)
    return verificaIbrida({ contesto: 'stato-gruppo', ed: contenuto.chiave_firma, pubblica, messaggio: testo, fe: fp.fe, fq: fp.fq })
      ? 'valida' : 'rifiutata';
  }
  if (!impronte.length) return 'ammessa';
  return stanzeIbride(io).includes(String(contenuto.stanza)) ? 'rifiutata' : 'da_aggiornare';
}

function elenco(membri) {
  return Array.from(new Set((membri || []).map((m) => String(m)))).sort();
}

// Regole della modifica (la firma si controlla a parte).
// [palacan-m6a2] ingressi: { membro: versione dello stato a cui e' entrato }. Chi entra prende la versione nuova; chi
// c'era la tiene per sempre; una volta che lo stato ha gli ingressi non li puo' piu' perdere (niente downgrade).
export function transizioneValida(precedente, nuovo, roomId) {
  if (!nuovo || nuovo.v !== 1 || String(nuovo.stanza) !== String(roomId)) return false;
  if (!Array.isArray(nuovo.membri) || !nuovo.creatore || !nuovo.autore || !Number.isInteger(nuovo.versione)) return false;
  if (!ingressiValidi(precedente, nuovo)) return false;  // [palacan-m6a2]
  if (!precedente) return nuovo.membri.includes(nuovo.autore);
  if (nuovo.versione <= precedente.versione || nuovo.creatore !== precedente.creatore) return false;
  const eCreatore = nuovo.autore === precedente.creatore;
  if (!eCreatore && !precedente.membri.includes(nuovo.autore)) return false;
  const tolti = precedente.membri.filter((m) => !nuovo.membri.includes(m));
  if (tolti.length && !eCreatore && !(tolti.length === 1 && tolti[0] === nuovo.autore)) return false;
  if ((nuovo.nome ?? null) !== (precedente.nome ?? null) && !eCreatore) return false;
  return true;
}

// [palacan-m6a2] Regole delle versioni d'ingresso.
export function ingressiValidi(precedente, nuovo) {
  const ing = nuovo.ingressi;
  if (ing === undefined) return !(precedente && precedente.ingressi);
  if (!ing || typeof ing !== 'object' || Array.isArray(ing)) return false;
  if (Object.keys(ing).some((k) => !nuovo.membri.includes(k))) return false;
  for (const m of nuovo.membri) {
    const v = ing[m];
    if (!Number.isInteger(v) || v < 0 || v > nuovo.versione) return false;
    // [palacan-m6a5d2a] primo stato visto da questo dispositivo (appena entrati, o pagina ricaricata): la storia non
    // si conosce, valgono solo i limiti. Lo stato di nascita (versione 1) resta con la regola severa.
    if (!precedente && nuovo.versione > 1) continue;
    const cera = Boolean(precedente && precedente.membri.includes(m));
    if (!cera && v !== nuovo.versione) return false;
    if (cera && precedente.ingressi && v !== precedente.ingressi[m]) return false;
    if (cera && !precedente.ingressi && v > precedente.versione) return false;
  }
  return true;
}

// [palacan-m6a2] Ingressi della prossima versione: chi c'era tiene il suo (0 = da prima degli ingressi), chi entra
// prende la versione nuova.
export function prossimiIngressi(precedente, membri, versioneNuova) {
  const prima = precedente && precedente.ingressi && typeof precedente.ingressi === 'object' ? precedente.ingressi : {};
  const giaDentro = new Set((precedente && precedente.membri) || []);
  const uscita = {};
  for (const m of elenco(membri)) {
    if (giaDentro.has(m)) uscita[m] = Number.isInteger(prima[m]) ? prima[m] : 0;
    else uscita[m] = versioneNuova;
  }
  return uscita;
}

// Firma valida, chiave pubblicata per l'autore, modifica permessa.
export async function statoValido(contenuto, precedente, roomId, { verifica = verificaOlm, chiavePubblicata, io = null, ibrido = esitoIbridoStato }) {
  if (!contenuto || !contenuto.firma || !contenuto.chiave_firma) return false;
  const testoFirmato = canonico(senzaFirma(contenuto));
  if (!verifica(contenuto.chiave_firma, testoFirmato, contenuto.firma)) return false;
  if (!(await chiavePubblicata(contenuto.autore, contenuto.chiave_firma))) return false;
  if (ibrido({ io, contenuto, testo: testoFirmato }) === 'rifiutata') return false;  // [palacan-pq5c]
  return transizioneValida(precedente, contenuto, roomId);
}

function applica(roomId, contenuto) {
  stati.set(String(roomId), contenuto);
  if (contenuto.nome) imparaNomeStanza(roomId, contenuto.nome, Date.parse(contenuto.modificato_il) || 0);
}

async function leggiEVerifica(roomId, segreto, gettone, dip) {
  const { stato, versione } = await dip.leggi(roomId, gettone);
  if (!stato) return { versione: Number(versione) || 0, contenuto: null };
  const contenuto = await decifraStato(segreto, roomId, stato);
  const precedente = stati.get(String(roomId)) || null;
  const valido = contenuto.versione === Number(versione)
    && (precedente && precedente.versione === contenuto.versione
      ? canonico(precedente) === canonico(contenuto)
      : await statoValido(contenuto, precedente, roomId, dip));
  if (valido) applica(roomId, contenuto);
  if (valido) ruotaSeTolti(roomId, precedente, contenuto, dip.io, dip);  // [palacan-m6a4]
  // [palacan-pq5c] stato con firma ibrida valida: stanza segnata (da qui niente stati con la sola ed25519);
  // stato scritto prima della chiave ML-DSA-65: valido, da riscrivere con la firma ibrida
  const esitoPq = valido && dip.io ? esitoIbridoStato({ io: dip.io, contenuto, testo: canonico(senzaFirma(contenuto)) }) : null;
  if (esitoPq === 'valida') segnaStanzaIbrida(dip.io, roomId);
  return { versione: Number(versione) || 0, contenuto: valido ? contenuto : null, rifiutato: !valido, daAggiornare: esitoPq === 'da_aggiornare' };
}

async function scrivi(roomId, segreto, gettone, versioneAttuale, campi, io, dip) {
  const contenuto = {
    v: 1, stanza: String(roomId), versione: versioneAttuale + 1, ...campi,
    membri: elenco(campi.membri), autore: io, chiave_firma: dip.miaChiave, modificato_il: new Date().toISOString(),
  };
  contenuto.ingressi = prossimiIngressi(stati.get(String(roomId)) || null, contenuto.membri, contenuto.versione);  // [palacan-m6a2]
  contenuto.firma = dip.firmatore(canonico(senzaFirma(contenuto)));
  const ibrida = firmaIbrida({ io, contesto: 'stato-gruppo', messaggio: canonico(senzaFirma(contenuto)), firmaEd: dip.firmatore });  // [palacan-pq5c]
  if (ibrida) contenuto.firma_pq = ibrida;
  const precedente = stati.get(String(roomId)) || null;
  if (!transizioneValida(precedente, contenuto, roomId)) return false;
  try {
    await dip.scrivi(roomId, gettone, await cifraStato(segreto, roomId, contenuto), versioneAttuale);
  } catch (_) {
    return false; // 409: qualcuno ha scritto prima; si riprova alla prossima sincronizzazione
  }
  applica(roomId, contenuto);
  if (ibrida) segnaStanzaIbrida(io, roomId);  // [palacan-pq5c]
  ruotaSeTolti(roomId, precedente, contenuto, io, dip);  // [palacan-m6a4]
  return true;
}

function dipendenze(token, altre = {}) {
  return {
    leggi: apiService.getRoomState,
    scrivi: apiService.putRoomState,
    // [palacan-n5e] /keys/query non ha mai pubblicato le chiavi di firma: si usano quelle imparate via Olm (mai dal server)
    chiavePubblicata: async (utente, chiave) => chiaveFirmaPerQuestoAccount(utente, chiave),
    ...altre,
  };
}

// Allinea lo stato ai partecipanti attuali (in parallelo alla condivisione delle chiavi). Mai un'eccezione.
export async function sincronizzaStatoGruppo({ roomId, utenti, io, token, firmatore, miaChiave, ...altre }) {
  try {
    const segreto = segretoConfermato(roomId);
    if (!segreto || !io || !firmatore || !miaChiave) return false;
    const dip = dipendenze(token, { firmatore, miaChiave, io, ...altre });  // [palacan-pq5c] io: chi verifica
    const gettone = await gettoneDa(segreto);
    const { versione, contenuto, rifiutato, daAggiornare } = await leggiEVerifica(roomId, segreto, gettone, dip);  // [palacan-pq5c] daAggiornare
    if (rifiutato) return false;
    const presenti = elenco((Array.isArray(utenti) ? utenti : []).map((u) => u?.username || u).filter(Boolean).concat([io]));
    if (!contenuto) {
      if (versione !== 0) return false;
      return scrivi(roomId, segreto, gettone, 0, { creatore: utenti?.creatore || io, membri: presenti, nome: null }, io, dip);
    }
    if (!contenuto.membri.includes(io)) return false;
    let membri = elenco(contenuto.membri.concat(presenti.filter((m) => !contenuto.membri.includes(m))));
    if (io === contenuto.creatore) membri = membri.filter((m) => presenti.includes(m) || m === io);
    if (canonico(membri) === canonico(contenuto.membri) && !(daAggiornare && firmaIbridaPronta(io))) return true;  // [palacan-pq5c]
    return scrivi(roomId, segreto, gettone, versione, { creatore: contenuto.creatore, membri, nome: contenuto.nome ?? null }, io, dip);
  } catch (_) {
    return false;
  }
}

// Il creatore rinomina: il nome nuovo va anche nello stato. Mai un'eccezione.
export async function aggiornaNomeStatoGruppo({ roomId, nome, io, token, firmatore, miaChiave, ...altre }) {
  try {
    const segreto = segretoConfermato(roomId);
    if (!segreto || !io || !firmatore || !miaChiave || !String(nome || '').trim()) return false;
    const dip = dipendenze(token, { firmatore, miaChiave, io, ...altre });  // [palacan-pq5c] io: chi verifica
    const gettone = await gettoneDa(segreto);
    const { versione, contenuto } = await leggiEVerifica(roomId, segreto, gettone, dip);
    if (!contenuto || contenuto.creatore !== io) return false;
    return scrivi(roomId, segreto, gettone, versione,
      { creatore: contenuto.creatore, membri: contenuto.membri, nome: String(nome).trim().slice(0, 100) }, io, dip);
  } catch (_) {
    return false;
  }
}

export function statoConosciuto(roomId) {
  return stati.get(String(roomId)) || null;
}

export function dimenticaStati() {
  stati.clear();
}

// [palacan-m6a4] Nello stato qualcuno non c'e' piu' (uscito o tolto): chi resta cambia il segreto di stanza. Non chi e'
// stato tolto (ha il segreto vecchio, che deve smettere di valere). Il primo che ci riesce vince, gli altri no.
function ruotaSeTolti(roomId, precedente, contenuto, io, dip = {}) {
  if (!precedente || !io || !contenuto || !contenuto.membri.includes(io)) return;
  if (!precedente.membri.some((m) => !contenuto.membri.includes(m))) return;
  Promise.resolve((dip.ruota || ruotaSegretoStanza)(roomId)).catch(() => false);
}

// [palacan-m6a4] Uscita da un gruppo privato: ci si toglie dallo stato firmato (solo se stessi: regola gia' prevista).
// Chi resta lo vede e cambia il segreto. Mai un'eccezione.
export async function esciDaStatoGruppo({ roomId, io, token, firmatore, miaChiave, ...altre }) {
  try {
    const segreto = segretoConfermato(roomId);
    if (!segreto || !io || !firmatore || !miaChiave) return false;
    const dip = dipendenze(token, { firmatore, miaChiave, io, ...altre });
    const gettone = await gettoneDa(segreto);
    const { versione, contenuto } = await leggiEVerifica(roomId, segreto, gettone, dip);
    if (!contenuto || !contenuto.membri.includes(io)) return true;
    const membri = contenuto.membri.filter((m) => m !== io);
    if (!membri.length) return true;
    return scrivi(roomId, segreto, gettone, versione, { creatore: contenuto.creatore, membri, nome: contenuto.nome ?? null }, io, dip);
  } catch (_) {
    return false;
  }
}

// [palacan-m6a5b] Sola lettura dello stato (niente firma, niente scrittura): i membri di una chat privata quando il server
// non li dice. Stesse verifiche di sempre (firma, chiave dell'autore, modifica permessa). Mai un'eccezione.
export async function leggiStatoGruppo(roomId, io) {
  try {
    const segreto = segretoConfermato(roomId);
    if (!segreto || !io) return null;
    const { contenuto } = await leggiEVerifica(roomId, segreto, await gettoneDa(segreto), dipendenze(null, { io }));
    return contenuto || null;
  } catch (_) {
    return null;
  }
}

// [palacan-m6a5d1] Chi firma le modifiche dello stato (io, firmatore, chiave ed25519 dell'account Olm): lo imposta l'app
// all'accesso, cosi' anche i moduli che non hanno l'account (inviti, creazione di un gruppo) possono scrivere lo stato.
let firmaStato = () => null;
export function impostaFirmaStato(fn) {
  firmaStato = typeof fn === 'function' ? fn : () => null;
}

function conFirma(argomenti = {}) {
  const dati = Object.fromEntries(Object.entries(argomenti).filter(([, v]) => v !== undefined && v !== null));
  if (dati.io && dati.firmatore && dati.miaChiave) return dati;
  let dalProvider = null;
  try {
    dalProvider = firmaStato();
  } catch (_) {
    dalProvider = null;
  }
  return { ...(dalProvider || {}), ...dati };
}

// [palacan-m6a5d1] Gruppo privato appena creato: primo stato firmato con il solo creatore (serve a invitare quando il
// server non sapra' piu' chi c'e'). Se uno stato c'e' gia', non lo tocca. Mai un'eccezione.
export async function statoInizialeGruppo(argomenti) {
  try {
    const { roomId, io, token, firmatore, miaChiave, ...altre } = conFirma(argomenti);
    const segreto = segretoConfermato(roomId);
    if (!segreto || !io || !firmatore || !miaChiave) return false;
    const dip = dipendenze(token, { firmatore, miaChiave, io, ...altre });
    const gettone = await gettoneDa(segreto);
    const { versione, contenuto } = await leggiEVerifica(roomId, segreto, gettone, dip);
    if (contenuto) return contenuto.membri.includes(io);
    if (versione !== 0) return false;
    return scrivi(roomId, segreto, gettone, 0, { creatore: io, membri: [io], nome: null }, io, dip);
  } catch (_) {
    return false;
  }
}

// [palacan-m6a5d1] Chi abbiamo invitato ha ACCETTATO (busta "palacan.ingresso"): entra nello stato firmato (qualunque
// membro puo' aggiungere). Prima di accettare nessuno entra nello stato, quindi nessuno riceve chiavi senza consenso.
// Restituisce true se ora e' nello stato. Mai un'eccezione.
export async function aggiungiAStatoGruppo(argomenti) {
  try {
    const { roomId, nuovo, io, token, firmatore, miaChiave, ...altre } = conFirma(argomenti);
    const segreto = segretoConfermato(roomId);
    const chi = String(nuovo || '').trim();
    if (!segreto || !io || !firmatore || !miaChiave || !chi || chi === io) return false;
    const dip = dipendenze(token, { firmatore, miaChiave, io, ...altre });
    const gettone = await gettoneDa(segreto);
    const { versione, contenuto } = await leggiEVerifica(roomId, segreto, gettone, dip);
    if (!contenuto || !contenuto.membri.includes(io)) return false;
    if (contenuto.membri.includes(chi)) return true;
    return scrivi(roomId, segreto, gettone, versione,
      { creatore: contenuto.creatore, membri: contenuto.membri.concat([chi]), nome: contenuto.nome ?? null }, io, dip);
  } catch (_) {
    return false;
  }
}
