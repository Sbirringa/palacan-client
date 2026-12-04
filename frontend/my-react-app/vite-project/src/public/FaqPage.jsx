// frontend/src/public/FaqPage.jsx  [palacan-dic9]
//
// Domande frequenti in 5 lingue (testiScene.js), divise in gruppi. Ogni risposta e' vera oggi: chiamate, dispositivi
// approvati, numero di sicurezza, cosa vede il server, cosa vede l'amministratore di un'azienda, post-quantum,
// verifica del sito. Le domande si aprono con <details>: funzionano anche senza JavaScript e con la tastiera, e lo
// stile e' quello degli articoli di PublicLayout.
import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from './PublicLayout';
import { BRAND } from '../components/palacanBrand';
import { useTestiScene } from './testiScene';
import { Etichetta, Chiusura, Pillola } from './Scene';

export default function FaqPage() {
  const t = useTestiScene();
  const f = t.faq;
  return (
    <PublicLayout>
      <h1>
        {f.title}
        <br />
        <span style={{ color: BRAND.nebbia }}>{f.dim}</span>
      </h1>

      {f.groups.map((g, gi) => (
        <section key={g.title} aria-label={g.title} style={{ marginTop: gi ? 56 : 48 }}>
          <Etichetta colore={BRAND.ghiaccio} style={{ marginBottom: 8 }}>{g.title}</Etichetta>
          {g.items.map((item, i) => (
            <details key={item.q} open={gi === 0 && i === 0}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </section>
      ))}

      <p style={{ marginTop: 56 }}>
        {f.more} <Link to="/documenti">{t.common.docs}</Link>.
      </p>

      <Chiusura titolo={t.ecosystem.close.title} testo={t.ecosystem.close.text}>
        <Pillola to="/" primario>{t.common.start}</Pillola>
      </Chiusura>
    </PublicLayout>
  );
}
