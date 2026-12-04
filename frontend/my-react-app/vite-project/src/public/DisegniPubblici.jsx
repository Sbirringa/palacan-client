// src/public/DisegniPubblici.jsx  [palacan-dic10]
//
// Piccoli disegni delle pagine Sicurezza e Tecnologia: mostrano come funziona una cosa invece di elencarla.
// Nessun testo scritto qui: le parole arrivano da testiPagine.js e testiScene.js (5 lingue).
import React from 'react';
import { Check, X } from 'lucide-react';
import { BRAND } from '../components/palacanBrand';
import { Riquadro, Etichetta, MONO, SUPERFICIE } from './Scene';

const GRIGIO_SPENTO = '#6E7084';

/** Mittente -> server -> destinatario: il server vede solo frammenti. */
export function DisegnoFlusso({ flow, esempio }) {
  const nodo = (titolo, contenuto, colore, speciale) => (
    <div style={{ flex: '1 1 0', minWidth: 0, padding: '18px 12px', borderRadius: 20, textAlign: 'center', background: speciale ? '#0B0C13' : SUPERFICIE, boxShadow: speciale ? 'inset 0 0 0 1px rgba(255,197,138,0.25)' : 'none' }}>
      <Etichetta colore={colore} style={{ marginBottom: 8, fontSize: 10, letterSpacing: '0.12em' }}>{titolo}</Etichetta>
      {contenuto}
    </div>
  );
  const filo = (da, a) => <span aria-hidden="true" style={{ flex: '0 0 18px', height: 1, background: `linear-gradient(90deg, ${da}, ${a})` }} />;
  return (
    <div style={{ width: '100%', maxWidth: 460, display: 'flex', alignItems: 'center', gap: 8 }}>
      {nodo(flow.sender, <p style={{ margin: 0, fontSize: 14 }}>{esempio}</p>, BRAND.nebbia)}
      {filo(BRAND.luce, BRAND.ghiaccio)}
      {nodo(flow.server, <p style={{ ...MONO, margin: 0, fontSize: 12, color: GRIGIO_SPENTO, overflowWrap: 'anywhere' }}>k7Qx·9fA2·mZ0p</p>, BRAND.ambra, true)}
      {filo(BRAND.ambra, BRAND.luce)}
      {nodo(flow.recipient, <p style={{ margin: 0, fontSize: 14 }}>{esempio}</p>, BRAND.nebbia)}
    </div>
  );
}

/** Righe "nome ... valore" in carattere monospaziato. */
export function DisegnoTabella({ righe }) {
  return (
    <Riquadro style={{ ...MONO, fontSize: 14, lineHeight: 2.1 }}>
      {righe.map(([nome, valore, accento]) => (
        <p key={nome} style={{ margin: 0, display: 'flex', justifyContent: 'space-between', gap: 16 }}>
          <span style={{ color: BRAND.nebbia }}>{nome}</span>
          <span style={{ color: accento ? BRAND.ambra : BRAND.luce, textAlign: 'right' }}>{valore}</span>
        </p>
      ))}
    </Riquadro>
  );
}

/** Busta classica dentro la busta post-quantum. */
export function DisegnoBuste({ v }) {
  return (
    <div style={{ width: '100%', maxWidth: 400, padding: 22, borderRadius: 30, boxShadow: 'inset 0 0 0 1px rgba(157,180,255,0.3)', background: 'rgba(157,180,255,0.04)' }}>
      <Etichetta colore={BRAND.ghiaccio} style={{ marginBottom: 14 }}>{v.pqEnvelope} · ML-KEM-768</Etichetta>
      <div style={{ padding: 22, borderRadius: 22, boxShadow: 'inset 0 0 0 1px rgba(255,197,138,0.3)', background: 'rgba(255,197,138,0.04)' }}>
        <Etichetta colore={BRAND.ambra} style={{ marginBottom: 14 }}>{v.classicEnvelope} · X25519</Etichetta>
        <p style={{ margin: 0, padding: 16, borderRadius: 14, background: SUPERFICIE, textAlign: 'center', fontSize: 15 }}>{v.chatKey}</p>
      </div>
      <p style={{ ...MONO, margin: '14px 0 0', fontSize: 12, color: BRAND.nebbia }}>{v.signatures}: Ed25519 + ML-DSA-65</p>
    </div>
  );
}

/** La chiave principale firma i dispositivi; uno sconosciuto resta fuori. */
export function DisegnoDispositivi({ v }) {
  const riga = (nome, stato, fuori) => (
    <p key={nome} style={{ margin: 0, display: 'flex', justifyContent: 'space-between', gap: 12, padding: '12px 14px', borderRadius: 14, background: fuori ? 'transparent' : SUPERFICIE, boxShadow: fuori ? 'inset 0 0 0 1px rgba(255,197,138,0.35)' : 'none' }}>
      <span style={{ color: fuori ? BRAND.nebbia : BRAND.luce }}>{nome}</span>
      <span style={{ color: fuori ? BRAND.ambra : BRAND.ghiaccio }}>{stato}</span>
    </p>
  );
  return (
    <Riquadro>
      <Etichetta style={{ marginBottom: 14 }}>{v.principal}</Etichetta>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 15 }}>
        {riga(v.phone, v.signed)}
        {riga(v.laptop, v.signed)}
        {riga(v.unknown, v.excluded, true)}
      </div>
    </Riquadro>
  );
}

/** Passphrase -> Argon2id nel browser -> backup cifrato sul server. */
export function DisegnoBackup({ v }) {
  const blocco = { margin: 0, padding: '16px 18px', borderRadius: 16, background: SUPERFICIE };
  return (
    <div style={{ ...MONO, width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14 }}>
      <p style={blocco}>{v.passphrase} <span aria-hidden="true" style={{ color: '#5B5D6E' }}>••••••••••••</span></p>
      <p style={{ margin: 0, paddingLeft: 18, color: BRAND.nebbia }}>↓ Argon2id · {v.inBrowser}</p>
      <p style={{ ...blocco, boxShadow: 'inset 0 0 0 1px rgba(157,180,255,0.3)' }}>{v.backup} <span style={{ color: BRAND.ghiaccio }}>→ {v.toServer}</span></p>
      <p style={{ margin: 0, paddingLeft: 18, color: BRAND.nebbia }}>{v.neverLeaves}</p>
    </div>
  );
}

/** Pillole affiancate (strumenti, dati sul dispositivo). */
export function DisegnoPillole({ voci, etichetta, nota }) {
  return (
    <div style={{ width: '100%', maxWidth: 420, padding: 28, borderRadius: 28, background: 'radial-gradient(circle at 50% 0%, rgba(157,180,255,0.12), #0B0C13 70%)', boxShadow: `inset 0 0 0 1px ${BRAND.linea}` }}>
      {etichetta ? <Etichetta colore={BRAND.ghiaccio} style={{ marginBottom: 18 }}>{etichetta}</Etichetta> : null}
      <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: 14 }}>
        {voci.map((x) => <li key={x} style={{ padding: '10px 14px', borderRadius: 999, background: SUPERFICIE }}>{x}</li>)}
      </ul>
      {nota ? <p style={{ ...MONO, margin: '18px 0 0', fontSize: 12, color: BRAND.nebbia }}>{nota}</p> : null}
    </div>
  );
}

/** Elenco di frasi in riquadri sottili (limiti, infrastruttura, cosa vede il server). */
export function DisegnoElenco({ voci, evidenzia = false }) {
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: 'none', width: '100%', maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 15, lineHeight: 1.55, color: 'rgba(243,241,236,0.84)' }}>
      {voci.map((x) => (
        <li key={x} style={{ padding: '16px 18px', borderRadius: 16, background: evidenzia ? SUPERFICIE : 'transparent', boxShadow: evidenzia ? 'none' : `inset 0 0 0 1px ${BRAND.linea}` }}>{x}</li>
      ))}
    </ul>
  );
}

/** Le parti del sistema, una sotto l'altra. */
export function DisegnoPila({ voci }) {
  return (
    <div style={{ width: '100%', maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {voci.map((x, i) => (
        <p key={x} style={{ margin: 0, padding: '18px 20px', borderRadius: 20, fontSize: 15, lineHeight: 1.5, background: i === 0 || i === 1 ? SUPERFICIE : '#0B0C13', boxShadow: i === 0 || i === 1 ? 'inset 0 0 0 1px rgba(157,180,255,0.3)' : `inset 0 0 0 1px ${BRAND.linea}` }}>{x}</p>
      ))}
    </div>
  );
}

/** Cosa puo' e cosa non puo' fare l'amministratore di un'azienda. */
export function DisegnoPuoNonPuo({ c }) {
  const colonna = (titolo, voci, Icona, colore, pieno) => (
    <div style={{ padding: 20, borderRadius: 18, background: pieno ? SUPERFICIE : 'transparent', boxShadow: pieno ? 'none' : `inset 0 0 0 1px ${BRAND.linea}` }}>
      <p style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 400 }}>{titolo}</p>
      <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, lineHeight: 1.5, color: 'rgba(243,241,236,0.82)' }}>
        {voci.map((x) => <li key={x} style={{ display: 'flex', gap: 8 }}><Icona size={15} color={colore} aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }} />{x}</li>)}
      </ul>
    </div>
  );
  return (
    <div style={{ width: '100%', maxWidth: 460, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
      {colonna(c.canTitle, c.can, Check, BRAND.ghiaccio, true)}
      {colonna(c.cannotTitle, c.cannot, X, BRAND.ambra, false)}
    </div>
  );
}
