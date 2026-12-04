// src/public/PaginaLegale.jsx  [palacan-dic12]
//
// Impaginazione comune di Privacy e Termini: titolo, data dell'ultimo aggiornamento, un riquadro "In breve" e le
// sezioni come testo da leggere (gli stili dell'articolo di PublicLayout), con un indice per saltare alla sezione.
// Nessun testo scritto qui: tutto arriva da testiLegali.js, in 5 lingue.
import React from 'react';
import { Check } from 'lucide-react';
import { BRAND } from '../components/palacanBrand';
import { DATA_TESTI_LEGALI, TITOLARE } from './testiLegali';
import { Etichetta, MONO, SUPERFICIE } from './Scene';

function dataLeggibile(lingua) {
  const [a, m, g] = DATA_TESTI_LEGALI.split('-').map(Number);
  try {
    return new Date(Date.UTC(a, m - 1, g)).toLocaleDateString(lingua, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  } catch {
    return DATA_TESTI_LEGALI;
  }
}

export default function PaginaLegale({ testi, pagina, lingua, conContatto = false }) {
  const p = testi[pagina];
  return (
    <>
      <h1>
        {p.title}
        <br />
        <span style={{ color: BRAND.nebbia }}>{p.dim}</span>
      </h1>
      <p style={{ ...MONO, fontSize: 13, color: BRAND.nebbia }}>{`${testi.updated}: ${dataLeggibile(lingua)}`}</p>

      <div className="not-prose" style={{ marginTop: 36, padding: 'clamp(22px, 3vw, 32px)', borderRadius: 24, background: SUPERFICIE, boxShadow: `inset 0 0 0 1px ${BRAND.linea}` }}>
        <Etichetta colore={BRAND.ghiaccio} style={{ marginBottom: 14 }}>{testi.summaryTitle}</Etichetta>
        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {p.summary.map((riga) => (
            <li key={riga} style={{ display: 'flex', gap: 10, fontSize: 16, lineHeight: 1.55, color: BRAND.luce }}>
              <Check size={17} color={BRAND.ghiaccio} aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }} />{riga}
            </li>
          ))}
        </ul>
      </div>

      <nav className="not-prose" aria-label={p.title} style={{ marginTop: 28 }}>
        <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {p.sections.map((s) => (
            <li key={s.key}>
              <a href={`#${pagina}-${s.key}`} className="pl-focus" style={{ display: 'inline-block', padding: '6px 12px', borderRadius: 999, fontSize: 13, color: BRAND.nebbia, textDecoration: 'none', boxShadow: `inset 0 0 0 1px ${BRAND.linea}` }}>{s.title}</a>
            </li>
          ))}
        </ol>
      </nav>

      {p.sections.map((s) => (
        <section key={s.key} id={`${pagina}-${s.key}`} style={{ scrollMarginTop: 96, display: 'flex', flexDirection: 'column', gap: '0.9em' }}>
          <h2>{s.title}</h2>
          {(s.paragraphs || []).map((testo) => <p key={testo}>{testo}</p>)}
          {s.key === 'controller' && conContatto ? (
            <p>
              {TITOLARE.email
                ? <>{testi.contactLabel}: <a href={`mailto:${TITOLARE.email}`}>{TITOLARE.email}</a></>
                : testi.contactPending}
            </p>
          ) : null}
          {s.items ? <ul>{s.items.map((v) => <li key={v}>{v}</li>)}</ul> : null}
          {s.after ? <p>{s.after}</p> : null}
        </section>
      ))}
    </>
  );
}
