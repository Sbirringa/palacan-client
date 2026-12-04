// frontend/src/public/AboutPage.jsx  [palacan-dic11]
//
// "Chi siamo": parla del progetto, non di persone. Prima diceva "siamo un team" e usava frasi da brochure; ora sono
// quattro principi veri e verificabili, in 5 lingue (testiScene.js), nello stile delle altre pagine pubbliche.
import React from 'react';
import PublicLayout from './PublicLayout';
import { BRAND, SPETTRO } from '../components/palacanBrand';
import { useTestiScene } from './testiScene';
import { useTestiPagine } from './testiPagine';
import { Comparsa, Chiusura, Pillola, TESTO_TENUE } from './Scene';
import { PulsanteRepository } from './SezioniPubbliche';

export default function AboutPage() {
  const ts = useTestiScene();
  const tp = useTestiPagine();
  const a = ts.about;
  return (
    <PublicLayout ampia>
      <h1>
        {a.title}
        <br />
        <span style={{ background: SPETTRO, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>{a.glow}</span>
      </h1>
      <p>{a.intro}</p>

      <section className="not-prose" style={{ marginTop: 'clamp(48px, 7vw, 96px)' }}>
        {a.principles.map((pr, i) => (
          <Comparsa key={pr.title} ritardo={i * 0.04}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px clamp(32px, 6vw, 96px)', padding: 'clamp(40px, 5vw, 64px) 0', borderTop: `1px solid ${BRAND.linea}` }}>
              <h2 style={{ flex: '1 1 340px', margin: 0, fontWeight: 300, fontSize: 'clamp(28px, 3.4vw, 44px)', lineHeight: 1.08, letterSpacing: '-0.035em', color: BRAND.luce }}>
                {pr.title}<br /><span style={{ color: BRAND.nebbia }}>{pr.dim}</span>
              </h2>
              <p style={{ flex: '1 1 380px', margin: 0, fontSize: 17, lineHeight: 1.7, fontWeight: 300, color: TESTO_TENUE }}>{pr.text}</p>
            </div>
          </Comparsa>
        ))}
      </section>

      <Chiusura titolo={a.close.title} grigio={a.close.dim}>
        <Pillola to="/" primario>{ts.common.start}</Pillola>
        <PulsanteRepository testo={tp.common.github} />
      </Chiusura>
    </PublicLayout>
  );
}
