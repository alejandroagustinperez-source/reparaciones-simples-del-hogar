'use client';

import { useEffect, useState } from 'react';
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

type Props = { pros: Row[]; whatsapp: (t: string) => string; onAbrir: (p: Row) => void; onListo: (p: Row) => void; onCargar: (p: Row) => void };

// Tarjeta con todo lo que se sabe del profesional.
function Tarjeta({ p, whatsapp, onAbrir, onListo, onCargar }: Omit<Props, 'pros'> & { p: Row }) {
  const dato = (titulo: string, v: any) => (v ? <span><b>{titulo}:</b> {v}</span> : null);
  return (
    <article className={s.card} style={{ '--estado': COLOR[p.agenda_tipo] } as React.CSSProperties}>
      <span className={s.badge}>{p.agenda_hora ? `${String(p.agenda_hora).slice(0, 5)} · ` : ''}{p.agenda_tipo}</span>
      <div className={s.cardTop}>
        {p.foto_url ? <img className={s.avatar} src={p.foto_url} alt="" /> : <span className={s.avatar} aria-hidden="true">{String(p.nombre).slice(0, 2).toUpperCase()}</span>}
        <div>
          <strong>{p.nombre}</strong>
          <span className={s.muted}>{[p.rubro, p.zona].filter(Boolean).join(' · ')}</span>
        </div>
      </div>
      {dato('Teléfono', p.telefono)}
      {dato('Lugar', p.agenda_lugar)}
      {dato('Dirección', p.direccion)}
      <span>
        <b>Google:</b>{' '}
        {p.google_puntaje ? <span className={s.stars}>★ {Number(p.google_puntaje).toFixed(1)} · {p.google_resenas ?? 0} reseñas</span> : 'sin reseñas'}
        {p.google_url && <> · <a href={p.google_url} target="_blank" rel="noopener" style={{ color: '#b45f06' }}>ver en Maps</a></>}
      </span>
      {dato('Matrícula', p.matricula ? `${p.matricula}${p.matricula_verificada ? ' (verificada)' : ''}` : '')}
      {dato('Disponibilidad', p.disponibilidad)}
      {dato('Estado', p.estado_contacto)}
      {dato('Detalle de la reunión', p.agenda_nota)}
      {p.notas && <span className={s.notas}>{p.notas}</span>}
      <div className={s.acciones}>
        {whatsapp(p.telefono) && <a className={`${s.btn} ${s.wa}`} href={whatsapp(p.telefono)} target="_blank" rel="noopener">WhatsApp</a>}
        <button className={s.btn} onClick={() => onAbrir(p)}>Cambiar</button>
        <button className={s.btn} onClick={() => onListo(p)}>Listo</button>
        <button className={`${s.btn} ${s.primary}`} onClick={() => onCargar(p)}>Aceptó: cargar datos</button>
      </div>
    </article>
  );
}

function Lista({ pros, ...r }: Props) {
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
              <Tarjeta key={p.id} p={p} whatsapp={r.whatsapp} onAbrir={r.onAbrir} onListo={r.onListo} onCargar={r.onCargar} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

// ---------- Calendario ----------
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const SEMANA = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const REUNION = ['Reunión confirmada', 'Reunión a confirmar'];
const DURACION = 60; // minutos que se reservan por reunión (charla + viaje)
const iso = (a: number, m: number, d: number) => `${a}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const min = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// Horario en el que podés atender, por tipo de día. Se guarda en este navegador.
type Disp = { sem: [number, number]; fin: [number, number] };
const DISP: Disp = { sem: [16 * 60, 21 * 60], fin: [9 * 60, 21 * 60] };
const HORAS = Array.from({ length: 17 }, (_, i) => (i + 6) * 60);

const libres = (reuniones: Row[], desde: number, hasta: number) => {
  const ocupado = reuniones.filter((r) => r.agenda_hora).map((r) => [min(r.agenda_hora), min(r.agenda_hora) + DURACION] as [number, number]).sort((a, b) => a[0] - b[0]);
  const huecos: [number, number][] = [];
  let cursor = desde;
  for (const [a, b] of ocupado) {
    if (a - cursor >= DURACION) huecos.push([cursor, a]);
    cursor = Math.max(cursor, b);
  }
  if (hasta - cursor >= DURACION) huecos.push([cursor, hasta]);
  return huecos;
};

export default function Agenda(props: Props) {
  const hoy = dia();
  const [vista, setVista] = useState<'calendario' | 'lista'>('calendario');
  const [mes, setMes] = useState(() => ({ a: Number(hoy.slice(0, 4)), m: Number(hoy.slice(5, 7)) - 1 }));
  const [sel, setSel] = useState(hoy);
  const [disp, setDisp] = useState<Disp>(DISP);

  useEffect(() => {
    try { const g = localStorage.getItem('rs_disponibilidad'); if (g) setDisp(JSON.parse(g)); } catch {}
  }, []);
  const cambiarDisp = (k: 'sem' | 'fin', i: 0 | 1, v: number) => {
    const n = { ...disp, [k]: i === 0 ? [v, disp[k][1]] : [disp[k][0], v] } as Disp;
    setDisp(n);
    try { localStorage.setItem('rs_disponibilidad', JSON.stringify(n)); } catch {}
  };

  const items = props.pros.filter((p) => p.agenda_tipo && p.agenda_fecha);
  const delDia = (f: string) => items.filter((p) => p.agenda_fecha === f).sort((a, b) => String(a.agenda_hora ?? '99').localeCompare(String(b.agenda_hora ?? '99')));

  const primero = new Date(mes.a, mes.m, 1);
  const hueco = (primero.getDay() + 6) % 7; // lunes primero
  const dias = new Date(mes.a, mes.m + 1, 0).getDate();
  const celdas: (number | null)[] = [...Array(hueco).fill(null), ...Array.from({ length: dias }, (_, i) => i + 1)];
  const moverMes = (n: number) => { const d = new Date(mes.a, mes.m + n, 1); setMes({ a: d.getFullYear(), m: d.getMonth() }); };

  const fecha = new Date(`${sel}T12:00:00`);
  const finde = fecha.getDay() === 0 || fecha.getDay() === 6;
  const ventana = finde ? disp.fin : disp.sem;
  const delSel = delDia(sel);
  const reuniones = delSel.filter((p) => REUNION.includes(p.agenda_tipo));
  const otros = delSel.filter((p) => !REUNION.includes(p.agenda_tipo));
  const huecos = libres(reuniones, ventana[0], ventana[1]);
  const sinFecha = props.pros.filter((p) => p.agenda_tipo && !p.agenda_fecha);

  return (
    <>
      <div className={s.row}>
        <button className={`${s.chip} ${vista === 'calendario' ? s.chipOn : ''}`} onClick={() => setVista('calendario')}>Calendario</button>
        <button className={`${s.chip} ${vista === 'lista' ? s.chipOn : ''}`} onClick={() => setVista('lista')}>Lista</button>
      </div>

      {vista === 'lista' ? <Lista {...props} /> : (
        <>
          <section className={s.panel}>
            <div className={s.row} style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
              <button className={s.btn} aria-label="Mes anterior" onClick={() => moverMes(-1)}>‹</button>
              <h2>{MESES[mes.m]} {mes.a}</h2>
              <button className={s.btn} aria-label="Mes siguiente" onClick={() => moverMes(1)}>›</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 4 }}>
              {SEMANA.map((d, i) => <small key={i} className={s.muted} style={{ textAlign: 'center', fontWeight: 700 }}>{d}</small>)}
              {celdas.map((d, i) => {
                if (!d) return <span key={i} />;
                const f = iso(mes.a, mes.m, d);
                const ev = delDia(f);
                const reu = ev.filter((p) => REUNION.includes(p.agenda_tipo));
                const conf = reu.filter((p) => p.agenda_tipo === 'Reunión confirmada').length;
                const on = f === sel;
                return (
                  <button key={i} onClick={() => setSel(f)} aria-label={`${d} de ${MESES[mes.m]}: ${reu.length} reuniones`} aria-pressed={on}
                    style={{ font: 'inherit', cursor: 'pointer', minHeight: 56, borderRadius: 10, padding: '6px 2px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                      border: on ? '2px solid #e8760c' : f === hoy ? '2px solid #1769c2' : '1px solid #e2e7ee', background: on ? '#fff4e8' : '#fff', color: '#1b2b42' }}>
                    <span style={{ fontWeight: f === hoy ? 800 : 600 }}>{d}</span>
                    <span style={{ display: 'flex', gap: 3, flexWrap: 'wrap', justifyContent: 'center' }}>
                      {Array.from({ length: conf }).map((_, k) => <i key={'c' + k} style={{ width: 9, height: 9, borderRadius: 9, background: '#1d8a4a' }} />)}
                      {Array.from({ length: reu.length - conf }).map((_, k) => <i key={'p' + k} style={{ width: 9, height: 9, borderRadius: 9, background: '#e8760c' }} />)}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className={s.muted}>Cada punto es una reunión: verde confirmada, naranja a confirmar. Borde azul: hoy. Los pendientes de escribirle no cuentan como reunión; los ves al tocar el día.</p>
          </section>

          <section className={s.panel}>
            <h2>{titulo(sel)}</h2>
            {reuniones.length === 0 && <p className={s.muted}>No tenés reuniones este día.</p>}
            {reuniones.map((p) => (
              <Tarjeta key={p.id} p={p} whatsapp={props.whatsapp} onAbrir={props.onAbrir} onListo={props.onListo} onCargar={props.onCargar} />
            ))}

            <h3>Horarios libres ({hhmm(ventana[0])} a {hhmm(ventana[1])})</h3>
            {huecos.length ? (
              <div className={s.chips}>
                {huecos.map(([a, b]) => <span key={a} className={s.chip} style={{ borderColor: '#1d8a4a', color: '#1d8a4a' }}>{hhmm(a)} a {hhmm(b)}</span>)}
              </div>
            ) : <p className={s.muted}>No te queda un hueco de una hora en ese horario.</p>}
            {reuniones.some((r) => !r.agenda_hora) && <p className={s.muted}>Hay reuniones sin hora: no se descuentan de los libres.</p>}
            <p className={s.muted}>Cada reunión ocupa {DURACION} minutos (charla y traslado).</p>

            {otros.length > 0 && (
              <>
                <h3>Para escribirles o esperar</h3>
                {otros.map((p) => (
                  <p key={p.id}><strong>{p.nombre}</strong> · {p.agenda_tipo}{p.agenda_nota ? ` — ${p.agenda_nota}` : ''}</p>
                ))}
              </>
            )}
          </section>

          <section className={s.panel}>
            <h3>Tus horarios para atender</h3>
            {(['sem', 'fin'] as const).map((k) => (
              <div key={k} className={s.row} style={{ flexWrap: 'nowrap' }}>
                <span style={{ minWidth: 88 }}>{k === 'sem' ? 'Lun a vie' : 'Sáb y dom'}</span>
                {[0, 1].map((i) => (
                  <select key={i} aria-label={`${k === 'sem' ? 'Lunes a viernes' : 'Fin de semana'} ${i === 0 ? 'desde' : 'hasta'}`} value={disp[k][i]} onChange={(e) => cambiarDisp(k, i as 0 | 1, Number(e.target.value))}>
                    {HORAS.map((h) => <option key={h} value={h}>{hhmm(h)}</option>)}
                  </select>
                ))}
              </div>
            ))}
            <p className={s.muted}>Se guarda en este navegador. Cámbialo si tenés otro horario libre.</p>
          </section>

          {sinFecha.length > 0 && (
            <section className={s.panel}>
              <h3>Sin fecha ({sinFecha.length})</h3>
              {sinFecha.map((p) => <p key={p.id}><strong>{p.nombre}</strong> · {p.agenda_tipo}{p.agenda_nota ? ` — ${p.agenda_nota}` : ''}</p>)}
            </section>
          )}
        </>
      )}
    </>
  );
}
