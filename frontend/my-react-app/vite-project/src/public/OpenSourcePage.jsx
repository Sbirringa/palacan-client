// frontend/src/public/OpenSourcePage.jsx  [palacan-v4] [palacan-dic11]
//
// Codice sorgente, rifatta a scene come le altre pagine pubbliche. Codice PUBBLICO e verificabile, ma non "open
// source": la licenza permette di leggere, compilare e verificare, non di riutilizzare. Testi in 5 lingue da
// testiPagine.js (useTestiPagine()), etichette dei disegni da testiScene.js. Nessun testo scritto qui dentro.
import React from 'react';
import PublicLayout from './PublicLayout';
import { useTestiPagine, suGitHub } from './testiPagine';
import { useTestiScene } from './testiScene';
import { RiquadroDocumentazione, LinkGitHub, PulsanteRepository } from './SezioniPubbliche';
import { Scena, Chiusura, Pillola, Riquadro, MONO } from './Scene';
import { DisegnoElenco, DisegnoPuoNonPuo, DisegnoFlusso } from './DisegniPubblici';
import { BRAND } from '../components/palacanBrand';

function DisegnoVerifica({ c }) {
  const riga = (nome, valore) => (
    <p style={{ margin: 0, display: 'flex', justifyContent: 'space-between', gap: 16 }}>
      <span style={{ color: BRAND.nebbia }}>{nome}</span><span style={{ color: BRAND.luce, textAlign: 'right' }}>{valore}</span>
    </p>
  );
  return (
    <Riquadro style={{ boxShadow: 'inset 0 0 0 1px rgba(157,180,255,0.3)' }}>
      <p style={{ margin: '0 0 18px', display: 'flex', alignItems: 'center', gap: 10, fontSize: 15 }}>
        <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 10, background: BRAND.ghiaccio, flexShrink: 0 }} />{c.verifyOk}
      </p>
      <div style={{ ...MONO, fontSize: 13, lineHeight: 2 }}>
        {riga(c.filesChecked, c.allFiles)}
        {riga(c.signature, 'Ed25519 + ML-DSA-65')}
        {riga(c.fingerprint, 'SHA-256')}
      </div>
    </Riquadro>
  );
}

function collegamento(sezione) {
  if (!sezione.link) return null;
  return <div style={{ marginTop: 24 }}><LinkGitHub href={suGitHub(sezione.link.href)}>{sezione.link.label}</LinkGitHub></div>;
}

export default function OpenSourcePage() {
  const t = useTestiPagine();
  const ts = useTestiScene();
  const c = ts.code;
  const o = t.openSource;
  const sez = Object.fromEntries(o.sections.map((x) => [x.key, x]));

  const disegni = {
    what: <DisegnoElenco voci={sez.what.items} evidenzia />,
    licence: <DisegnoPuoNonPuo c={c} />,
    build: <DisegnoVerifica c={c} />,
    server: <DisegnoFlusso flow={t.common.flow} esempio={ts.visual.sample} />,
    checks: <DisegnoElenco voci={sez.checks.items} />,
  };
  const ordine = ['what', 'licence', 'build', 'server', 'checks'];
  // l'elenco "cosa chiunque puo' controllare" e' gia' il disegno: il testo della scena e' la frase finale
  const testo = (s) => (s.key === 'checks' ? [o.outro] : s.paragraphs || []);

  return (
    <PublicLayout ampia>
      <h1>{o.title}</h1>
      <p>{o.intro}</p>
      <div className="not-prose" style={{ margin: '28px 0 16px' }}>
        <PulsanteRepository testo={t.common.github} />
      </div>
      <RiquadroDocumentazione comuni={t.common} />

      {ordine.map((chiave, i) => {
        const sezione = sez[chiave];
        return (
          <Scena key={chiave} inversa={i % 2 === 1} titolo={sezione.title} testo={testo(sezione)} sotto={collegamento(sezione)}>
            {disegni[chiave]}
          </Scena>
        );
      })}

      <Chiusura titolo={sez.report.title} testo={sez.report.paragraphs[0]}>
        <Pillola href={suGitHub(sez.report.link.href)} primario>{sez.report.link.label}</Pillola>
        <PulsanteRepository testo={t.common.github} />
      </Chiusura>
    </PublicLayout>
  );
}
