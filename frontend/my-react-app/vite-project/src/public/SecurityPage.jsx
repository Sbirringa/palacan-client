// frontend/src/public/SecurityPage.jsx  [palacan-v4] [palacan-dic10]
//
// Sicurezza, rifatta a scene come Ecosistema e FAQ: ogni sezione e' una frase con, accanto, un disegno che la mostra.
// Testi in 5 lingue da testiPagine.js (useTestiPagine()), etichette dei disegni da testiScene.js. Nessun testo
// scritto qui dentro.
import React from 'react';
import PublicLayout from './PublicLayout';
import { useTestiPagine, suGitHub } from './testiPagine';
import { useTestiScene } from './testiScene';
import { RiquadroDocumentazione, LinkGitHub } from './SezioniPubbliche';
import { Scena, Chiusura, Pillola } from './Scene';
import {
  DisegnoFlusso, DisegnoTabella, DisegnoBuste, DisegnoDispositivi, DisegnoBackup, DisegnoPillole, DisegnoElenco,
  DisegnoPuoNonPuo,
} from './DisegniPubblici';

function collegamento(sezione) {
  if (!sezione.link) return null;
  return <div style={{ marginTop: 24 }}><LinkGitHub href={suGitHub(sezione.link.href)}>{sezione.link.label}</LinkGitHub></div>;
}

export default function SecurityPage() {
  const t = useTestiPagine();
  const v = useTestiScene().visual;
  const s = t.security;
  const sez = Object.fromEntries(s.sections.map((x) => [x.key, x]));

  const disegni = {
    e2ee: <DisegnoFlusso flow={t.common.flow} esempio={v.sample} />,
    olm: <DisegnoTabella righe={[[v.chatKeyRow, v.chatKeyWhen], [v.deviceLeaves, v.newKey, true]]} />,
    pq: <DisegnoBuste v={v} />,
    verify: <DisegnoDispositivi v={v} />,
    keys: <DisegnoBackup v={v} />,
    infra: <DisegnoElenco voci={sez.infra.items} evidenzia />,
    proofs: <DisegnoPillole voci={v.proofs} />,
    limits: <DisegnoElenco voci={sez.limits.items} />,
  };
  const ordine = ['e2ee', 'olm', 'pq', 'verify', 'keys', 'infra', 'proofs', 'limits'];

  return (
    <PublicLayout ampia>
      <h1>{s.title}</h1>
      <p>{s.intro}</p>
      <RiquadroDocumentazione comuni={t.common} />

      {ordine.map((chiave, i) => {
        const sezione = sez[chiave];
        return (
          <React.Fragment key={chiave}>
            <Scena inversa={i % 2 === 1} titolo={sezione.title} testo={sezione.paragraphs || []} sotto={collegamento(sezione)}>
              {disegni[chiave]}
            </Scena>
            {chiave === 'keys' ? (
              <Scena inversa titolo={s.company.title} testo={[...s.company.paragraphs, s.company.after]}>
                <DisegnoPuoNonPuo c={s.company} />
              </Scena>
            ) : null}
          </React.Fragment>
        );
      })}

      <Chiusura titolo={sez.report.title} testo={sez.report.paragraphs[0]}>
        <Pillola href={suGitHub(sez.report.link.href)} primario>{sez.report.link.label}</Pillola>
        <Pillola to="/documenti">{t.common.docsCta}</Pillola>
      </Chiusura>
    </PublicLayout>
  );
}
