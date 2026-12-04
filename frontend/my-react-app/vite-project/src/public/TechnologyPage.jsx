// frontend/src/public/TechnologyPage.jsx  [palacan-v4] [palacan-dic10]
//
// Tecnologia, rifatta a scene: le parti del sistema, le chiavi, i dati sul dispositivo, il backup, l'accesso, cosa vede
// il server e la verificabilita'. Testi in 5 lingue da testiPagine.js (useTestiPagine()), etichette dei disegni da
// testiScene.js. Nessun testo scritto qui dentro.
import React from 'react';
import PublicLayout from './PublicLayout';
import { useTestiPagine, suGitHub } from './testiPagine';
import { useTestiScene } from './testiScene';
import { RiquadroDocumentazione, LinkGitHub, PulsanteRepository } from './SezioniPubbliche';
import { Scena, Chiusura, Pillola, Riquadro, Etichetta } from './Scene';
import { DisegnoPila, DisegnoTabella, DisegnoBackup, DisegnoPillole, DisegnoElenco } from './DisegniPubblici';
import { BRAND } from '../components/palacanBrand';

function DisegnoAccesso({ n }) {
  return (
    <Riquadro>
      <Etichetta style={{ marginBottom: 10 }}>{n.label}</Etichetta>
      <p style={{ margin: 0, padding: '16px 18px', borderRadius: 16, background: 'rgba(243,241,236,0.04)', boxShadow: 'inset 0 0 0 1px rgba(157,180,255,0.35)', fontSize: 22, fontWeight: 400 }}>
        {n.example}<span aria-hidden="true" style={{ color: BRAND.ghiaccio }}>|</span>
      </p>
      <p style={{ margin: '22px 0 0', display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 13, color: BRAND.nebbia }}>
        {n.crossed.map((x) => <s key={x}>{x}</s>)}
      </p>
    </Riquadro>
  );
}

function collegamento(sezione) {
  if (!sezione.link) return null;
  return <div style={{ marginTop: 24 }}><LinkGitHub href={suGitHub(sezione.link.href)}>{sezione.link.label}</LinkGitHub></div>;
}

export default function TechnologyPage() {
  const t = useTestiPagine();
  const ts = useTestiScene();
  const v = ts.visual;
  const g = t.technology;
  const sez = Object.fromEntries(g.sections.map((x) => [x.key, x]));

  const disegni = {
    stack: <DisegnoPila voci={sez.stack.items} />,
    keys: <DisegnoTabella righe={[[v.chatKeyRow, v.chatKeyWhen], [v.pqKeys, v.pqWhen], [v.deviceLeaves, v.newKey, true]]} />,
    storage: <DisegnoPillole etichetta={v.onDevice} voci={v.stored} nota={v.nonExtractable} />,
    backup: <DisegnoBackup v={v} />,
    auth: <DisegnoAccesso n={ts.ecosystem.name} />,
    server: <DisegnoElenco voci={sez.server.items} evidenzia />,
  };
  const ordine = ['stack', 'keys', 'storage', 'backup', 'auth', 'server'];
  // la pila delle parti e' gia' il testo: la scena "stack" non ripete l'elenco
  const testo = (sezione) => [...(sezione.paragraphs || []), ...(sezione.after ? [sezione.after] : [])];

  return (
    <PublicLayout ampia>
      <h1>{g.title}</h1>
      <p>{g.intro}</p>
      <RiquadroDocumentazione comuni={t.common} />

      {ordine.map((chiave, i) => {
        const sezione = sez[chiave];
        return (
          <Scena key={chiave} inversa={i % 2 === 1} titolo={sezione.title} testo={testo(sezione)} sotto={collegamento(sezione)}>
            {disegni[chiave]}
          </Scena>
        );
      })}

      <Chiusura titolo={sez.build.title} testo={sez.build.paragraphs[0]}>
        <Pillola href={suGitHub(sez.build.link.href)} primario>{sez.build.link.label}</Pillola>
        <PulsanteRepository testo={t.common.github} />
      </Chiusura>
    </PublicLayout>
  );
}
