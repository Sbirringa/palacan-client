// frontend/src/public/DocumentsPage.jsx  [palacan-v4b] [palacan-dic11]
//
// Pagina "Documenti": l'UNICO posto del sito con i PDF da scaricare. Le altre pagine non linkano i PDF uno per uno,
// rimandano tutte qui (RiquadroDocumentazione). I PDF sono solo in inglese e sono generati dai documenti pubblici
// su GitHub (docs/*.md, SECURITY.md); l'elenco e' DOCUMENTI in testiPagine.js (tests/v4bDocumenti.test.js).
// [palacan-dic11] stessa grafica delle pagine a scene: il whitepaper in evidenza, gli altri come righe pulite.
import React from 'react';
import { Download, ArrowUpRight } from 'lucide-react';
import PublicLayout from './PublicLayout';
import { useTestiPagine, DOCUMENTI, DATA_DOCUMENTI, suGitHub } from './testiPagine';
import { Comparsa, Etichetta, MONO, TESTO_TENUE, SUPERFICIE } from './Scene';
import { BRAND } from '../components/palacanBrand';

function dataLeggibile(locale) {
  const [a, m, g] = DATA_DOCUMENTI.split('-').map(Number);
  try {
    return new Date(Date.UTC(a, m - 1, g)).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  } catch {
    return DATA_DOCUMENTI;
  }
}

const PULSANTE = {
  display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, padding: '0 20px', borderRadius: 999,
  fontSize: 14, textDecoration: 'none', whiteSpace: 'nowrap',
};

function Scarica({ doc, d, primario = false }) {
  return (
    <a
      href={doc.file}
      download
      className="pl-focus"
      style={{ ...PULSANTE, fontWeight: primario ? 500 : 400, background: primario ? BRAND.luce : 'transparent', color: primario ? BRAND.abisso : BRAND.luce, boxShadow: primario ? 'none' : `inset 0 0 0 1px ${BRAND.lineaForte}` }}
    >
      <Download size={15} aria-hidden="true" />{d.download}
    </a>
  );
}

function Fonti({ doc, d }) {
  return (
    <p style={{ margin: '10px 0 0', fontSize: 13, color: BRAND.nebbia }}>
      {d.source}:{' '}
      {doc.fonti.map((f, i) => (
        <React.Fragment key={f}>
          {i > 0 ? ' · ' : null}
          <a href={suGitHub(f)} target="_blank" rel="noopener noreferrer" style={{ color: BRAND.nebbia, whiteSpace: 'nowrap' }}>
            {f.split('/').pop()}<ArrowUpRight size={12} aria-hidden="true" style={{ display: 'inline', verticalAlign: '-1px' }} />
          </a>
        </React.Fragment>
      ))}
    </p>
  );
}

function Dettagli({ doc, d }) {
  return <span style={{ ...MONO, fontSize: 12, color: BRAND.nebbia }}>PDF · {doc.pagine} {d.pages} · {doc.kb} KB · {d.english}</span>;
}

export default function DocumentsPage() {
  const t = useTestiPagine();
  const d = t.documents;
  const [primo, ...altri] = DOCUMENTI;
  const testoPrimo = d.items[primo.key];
  return (
    <PublicLayout ampia>
      <h1>{d.title}</h1>
      <p>{d.intro}</p>
      <p style={{ ...MONO, fontSize: 13, color: BRAND.nebbia }}>{`${d.version} ${dataLeggibile(d.locale)}`}</p>

      <Comparsa className="not-prose" style={{ marginTop: 48 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '28px 48px', padding: 'clamp(28px, 4vw, 48px)', borderRadius: 32, background: `radial-gradient(circle at 85% 20%, rgba(157,180,255,0.16), ${SUPERFICIE} 60%)`, boxShadow: 'inset 0 0 0 1px rgba(157,180,255,0.25)' }}>
          <div style={{ flex: '1 1 420px', minWidth: 0 }}>
            <Etichetta colore={BRAND.ghiaccio} style={{ marginBottom: 14 }}>{d.featured}</Etichetta>
            <h2 style={{ margin: '0 0 12px', fontWeight: 300, fontSize: 'clamp(30px, 3.4vw, 44px)', lineHeight: 1.05, letterSpacing: '-0.035em', color: BRAND.luce }}>{testoPrimo.title}</h2>
            <p style={{ margin: 0, maxWidth: 560, fontSize: 16, lineHeight: 1.65, fontWeight: 300, color: TESTO_TENUE }}>{testoPrimo.description}</p>
            <Fonti doc={primo} d={d} />
          </div>
          <div style={{ flex: '0 0 auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 12 }}>
            <Scarica doc={primo} d={d} primario />
            <Dettagli doc={primo} d={d} />
          </div>
        </div>
      </Comparsa>

      <section className="not-prose" style={{ marginTop: 64 }}>
        <Etichetta style={{ marginBottom: 8 }}>{d.parts}</Etichetta>
        {altri.map((doc, i) => {
          const testo = d.items[doc.key];
          return (
            <Comparsa key={doc.key} ritardo={i * 0.05}>
              <article style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '16px 32px', padding: '28px 0', borderTop: `1px solid ${BRAND.linea}`, borderBottom: i === altri.length - 1 ? `1px solid ${BRAND.linea}` : 'none' }}>
                <div style={{ flex: '1 1 420px', minWidth: 0 }}>
                  <h3 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 400, letterSpacing: '-0.01em', color: BRAND.luce }}>{testo.title}</h3>
                  <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, fontWeight: 300, color: BRAND.nebbia }}>{testo.description}</p>
                  <Fonti doc={doc} d={d} />
                </div>
                <Dettagli doc={doc} d={d} />
                <Scarica doc={doc} d={d} />
              </article>
            </Comparsa>
          );
        })}
      </section>

      <section className="not-prose" style={{ marginTop: 48, maxWidth: 720 }}>
        <p style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 400, color: BRAND.luce }}>{d.originTitle}</p>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, fontWeight: 300, color: BRAND.nebbia }}>{d.origin}</p>
      </section>
    </PublicLayout>
  );
}
