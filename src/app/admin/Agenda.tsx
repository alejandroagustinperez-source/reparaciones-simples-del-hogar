'use client';

import s from './admin.module.css';

type Row = Record<string, any>;

const COLOR: Record<string, string> = {
  'Reunión confirmada': '#1d8a4a',
  'Reunión a confirmar': '#e8760c',
  Escribirle: '#1769c2',
  'Esperar respuesta': '#5d6b80',
};

// Las fechas se comparan como texto "2026-12-15", en la hora local de quien mira el tablero.
const dia = (sumar = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + sumar);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const titulo = (f: string) => {
  if (!f) return 'Sin fecha: esperan ellos o queda pendiente';
  const largo = new Date(`${f}T12:00:00`).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
  if (f === dia()) return `Hoy, ${largo}`;
  if (f === dia(1)) return `Mañana, ${largo}`;
  return f < dia() ? `Atrasado: ${largo}` : largo.charAt(0).toUpperCase() + largo.slice(1);
};

export default function Agenda({ pros, whatsapp, onAbrir, onListo }: { pros: Row[]; whatsapp: (t: string) => string; onAbrir: (p: Row) => void; onListo: (p: Row) => void }) {
  const items = pros
    .filter((p) => p.agenda_tipo)
    .sort((a, b) => `${a.agenda_fecha ?? '9999'} ${a.agenda_hora ?? '99'}`.localeCompare(`${b.agenda_fecha ?? '9999'} ${b.agenda_hora ?? '99'}`));
  const fechas = Array.from(new Set(items.map((p) => p.agenda_fecha ?? '')));

  if (!items.length) return <p className={s.empty}>No hay nada agendado. Se carga desde la ficha de cada profesional, en “Agenda”.</p>;

  return (
    <>
      {fechas.map((f) => (
        <section key={f} className={s.panel}>
          <h3>{titulo(f)}</h3>
          <div className={s.grid}>
            {items.filter((p) => (p.agenda_fecha ?? '') === f).map((p) => (
              <article key={p.id} className={s.card} style={{ '--estado': COLOR[p.agenda_tipo] } as React.CSSProperties}>
                <span className={s.badge}>{p.agenda_hora ? `${String(p.agenda_hora).slice(0, 5)} · ` : ''}{p.agenda_tipo}</span>
                <strong>{p.nombre}</strong>
                <span className={s.muted}>{p.rubro} · {p.telefono}</span>
                {p.agenda_nota && <span>{p.agenda_nota}</span>}
                <div className={s.acciones}>
                  {whatsapp(p.telefono) && <a className={`${s.btn} ${s.wa}`} href={whatsapp(p.telefono)} target="_blank" rel="noopener">WhatsApp</a>}
                  <button className={s.btn} onClick={() => onAbrir(p)}>Cambiar</button>
                  <button className={s.btn} onClick={() => onListo(p)}>Listo</button>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
