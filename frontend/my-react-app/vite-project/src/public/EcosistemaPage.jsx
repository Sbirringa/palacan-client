// frontend/src/public/EcosistemaPage.jsx  [palacan-dic9]
//
// "Ecosistema": cosa si fa su Palacan, per sé e per un'azienda. Rifatta a scene (Scene.jsx), in 5 lingue
// (testiScene.js). Testi allineati all'app di oggi: niente notifiche salvate sul server per gli account personali,
// gruppi personali creati dall'app (senza password e senza membri sul server), password delle stanze solo in azienda,
// registro amministrativo senza orari, l'amministratore vede chi scrive ma non cosa.
import React from 'react';
import { Heart, Mic, Video, PhoneOff } from 'lucide-react';
import PublicLayout from './PublicLayout';
import { BRAND, SPETTRO } from '../components/palacanBrand';
import { useTestiScene } from './testiScene';
import { Scena, Chiusura, Pillola, Riquadro, Etichetta, MONO, SUPERFICIE } from './Scene';

function DisegnoNome({ s }) {
  return (
    <Riquadro style={{ background: `linear-gradient(180deg, ${SUPERFICIE}, #0B0C13)`, boxShadow: `inset 0 0 0 1px ${BRAND.linea}, 0 40px 120px -40px rgba(157,180,255,0.25)` }}>
      <Etichetta style={{ marginBottom: 10 }}>{s.label}</Etichetta>
      <p style={{ margin: 0, padding: '16px 18px', borderRadius: 16, background: 'rgba(243,241,236,0.04)', boxShadow: 'inset 0 0 0 1px rgba(157,180,255,0.35)', fontSize: 22, fontWeight: 400 }}>
        {s.example}<span aria-hidden="true" style={{ color: BRAND.ghiaccio }}>|</span>
      </p>
      <p style={{ margin: '22px 0 0', display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 13, color: BRAND.nebbia }}>
        {s.crossed.map((x) => <s key={x}>{x}</s>)}
      </p>
    </Riquadro>
  );
}

function DisegnoChat({ s }) {
  const bolla = { margin: 0, maxWidth: '78%', padding: '12px 16px', fontSize: 15, lineHeight: 1.5 };
  return (
    <div style={{ width: '100%', maxWidth: 380, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p style={{ ...bolla, alignSelf: 'flex-start', borderRadius: '20px 20px 20px 6px', background: '#171924' }}>{s.bubbles[0]}</p>
      <p style={{ ...bolla, alignSelf: 'flex-end', borderRadius: '20px 20px 6px 20px', background: BRAND.luce, color: BRAND.abisso, fontWeight: 400 }}>{s.bubbles[1]}</p>
      <p style={{ margin: '-4px 6px 0 0', alignSelf: 'flex-end', display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 999, background: '#171924', fontSize: 13 }}>
        <Heart size={13} fill={BRAND.ambra} color={BRAND.ambra} aria-hidden="true" />2
      </p>
      <p style={{ ...MONO, margin: '8px 0 0', alignSelf: 'center', padding: '6px 12px', borderRadius: 999, background: 'rgba(255,197,138,0.1)', color: BRAND.ambra, fontSize: 12 }}>{s.timer}</p>
    </div>
  );
}

function DisegnoChiamata({ s }) {
  const tasto = { width: 52, height: 52, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' };
  return (
    <div style={{ width: '100%', maxWidth: 300, padding: '36px 28px', borderRadius: 36, textAlign: 'center', background: 'radial-gradient(circle at 50% 30%, rgba(157,180,255,0.16), #0B0C13 70%)', boxShadow: `inset 0 0 0 1px ${BRAND.linea}` }}>
      <div aria-hidden="true" style={{ width: 88, height: 88, margin: '0 auto 18px', borderRadius: '50%', background: `linear-gradient(135deg, ${BRAND.ghiaccio}, ${BRAND.ambra})`, opacity: 0.85 }} />
      <p style={{ margin: 0, fontSize: 22, fontWeight: 400 }}>{s.who}</p>
      <p style={{ ...MONO, margin: '6px 0 26px', fontSize: 13, color: BRAND.nebbia }}>{s.status}</p>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 14 }}>
        <span role="img" aria-label={s.mute} style={{ ...tasto, background: 'rgba(243,241,236,0.08)' }}><Mic size={20} strokeWidth={1.6} aria-hidden="true" /></span>
        <span role="img" aria-label={s.video} style={{ ...tasto, background: 'rgba(243,241,236,0.08)' }}><Video size={20} strokeWidth={1.6} aria-hidden="true" /></span>
        <span role="img" aria-label={s.end} style={{ ...tasto, background: '#C8504A' }}><PhoneOff size={20} strokeWidth={1.6} aria-hidden="true" /></span>
      </div>
    </div>
  );
}

const NUMERO_DI_ESEMPIO = ['37104', '88251', '04917', '62380', '19455', '73026', '51842', '90613'];

function DisegnoNumero({ s }) {
  return (
    <Riquadro>
      <Etichetta style={{ marginBottom: 16 }}>{s.label}</Etichetta>
      <p style={{ ...MONO, margin: 0, display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '12px 8px', fontSize: 'clamp(16px, 1.6vw, 20px)' }}>
        {NUMERO_DI_ESEMPIO.map((n) => <span key={n}>{n}</span>)}
      </p>
      <p style={{ margin: '22px 0 0', display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: BRAND.ghiaccio }}>
        <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 8, background: BRAND.ghiaccio }} />{s.ok}
      </p>
    </Riquadro>
  );
}

function DisegnoServer({ s }) {
  const valori = ['7f3a·c91e·…', '—', '—', '—', s.encrypted];
  return (
    <Riquadro style={{ ...MONO, fontSize: 14, lineHeight: 2.1 }}>
      {s.rows.map((r, i) => (
        <p key={r} style={{ margin: 0, display: 'flex', justifyContent: 'space-between', gap: 16 }}>
          <span style={{ color: BRAND.nebbia }}>{r}</span>
          <span style={{ color: i === 0 ? BRAND.luce : i === valori.length - 1 ? BRAND.ambra : '#5B5D6E' }}>{valori[i]}</span>
        </p>
      ))}
    </Riquadro>
  );
}

function DisegnoAzienda({ s }) {
  return (
    <Riquadro style={{ padding: 0, maxWidth: 440, overflow: 'hidden' }}>
      <Etichetta style={{ padding: '16px 22px', borderBottom: `1px solid ${BRAND.linea}` }}>{s.panel}</Etichetta>
      <div style={{ padding: '8px 22px 18px', fontSize: 15 }}>
        {s.people.map((p, i) => (
          <p key={i} style={{ margin: 0, padding: '12px 0', display: 'flex', justifyContent: 'space-between', gap: 16, borderBottom: i < s.people.length - 1 ? '1px solid rgba(243,241,236,0.06)' : 'none' }}>
            <span>{p}</span>
            <span role="img" aria-label={s.hidden} style={{ ...MONO, color: '#5B5D6E' }}>{['•••••• ••• ••••', '•••• •••••••', '••••••• •• •••'][i % 3]}</span>
          </p>
        ))}
      </div>
    </Riquadro>
  );
}

export default function EcosistemaPage() {
  const t = useTestiScene();
  const e = t.ecosystem;
  return (
    <PublicLayout ampia>
      <h1>
        {e.title}
        <br />
        <span style={{ background: SPETTRO, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>{e.glow}</span>
      </h1>
      <p>{e.intro}</p>
      <div className="not-prose" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: '36px 0 72px' }}>
        <Pillola href="#per-te" primario>{e.forYou}</Pillola>
        <Pillola href="#per-azienda">{e.forCompany}</Pillola>
      </div>

      <Scena id="per-te" titolo={e.name.title} grigio={e.name.dim} testo={e.name.text}><DisegnoNome s={e.name} /></Scena>
      <Scena inversa titolo={e.chats.title} grigio={e.chats.dim} testo={e.chats.text}><DisegnoChat s={e.chats} /></Scena>
      <Scena titolo={e.calls.title} grigio={e.calls.dim} testo={e.calls.text}><DisegnoChiamata s={e.calls} /></Scena>
      <Scena inversa titolo={e.verify.title} grigio={e.verify.dim} testo={e.verify.text}><DisegnoNumero s={e.verify} /></Scena>
      <Scena titolo={e.server.title} grigio={e.server.dim} testo={e.server.text}><DisegnoServer s={e.server} /></Scena>
      <Scena
        id="per-azienda"
        inversa
        sopra={e.company.eyebrow}
        titolo={e.company.title}
        grigio={e.company.dim}
        testo={[e.company.text, e.company.admin]}
        sotto={<p style={{ margin: '16px 0 0', maxWidth: 460, fontSize: 14, lineHeight: 1.6, color: BRAND.nebbia }}>{e.company.tip}</p>}
      >
        <DisegnoAzienda s={e.company} />
      </Scena>

      <Chiusura titolo={e.close.title} testo={e.close.text}>
        <Pillola to="/" primario>{t.common.start}</Pillola>
      </Chiusura>
    </PublicLayout>
  );
}
