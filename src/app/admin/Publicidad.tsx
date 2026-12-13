'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import s from './admin.module.css';

// Maneja desde acá lo que muestra la pantalla del auto (ap-cm.vercel.app/pantalla, repo apcm).
const PANTALLA = 'https://ap-cm.vercel.app/pantalla/';

type Paso = { problema: string; solucion: string; visual?: unknown };
type Datos = {
  marca: string; tema: string[]; url: string;
  portada: { titulo: string; texto: string; visual?: { fotos?: string[] } & Record<string, unknown> };
  pasos: Paso[];
  cierre: { titulo: string; texto: string; leyendaQr: string; direccion: string };
};
type Aviso = { id: string; orden: number; activo: boolean; desde: string | null; hasta: string | null; datos: Datos };
type Estado = { visto: string; vueltas: Record<string, number> } | null;

const COLORES: [string, string[]][] = [
  ['Azul y naranja', ['#14243d', '#2a5184', '#ff8a1f']],
  ['Fucsia', ['#4a0b33', '#b4235f', '#ffb02e']],
  ['Negro y amarillo', ['#101216', '#2b2f3a', '#f2b705']],
  ['Verde azulado', ['#0c2b2b', '#17504b', '#d9a43b']],
  ['Violeta', ['#1b1035', '#4b2a8a', '#ffd23f']],
  ['Verde', ['#052e22', '#0f7a55', '#ffd23f']],
  ['Rojo', ['#3d0c0c', '#a82a2a', '#ffd23f']],
];

const NUEVO = (orden: number): Aviso => ({
  id: `aviso-${Date.now().toString(36)}`, orden, activo: true, desde: null, hasta: null,
  datos: {
    marca: '', tema: COLORES[0][1], url: '',
    portada: { titulo: '', texto: '' },
    pasos: [{ problema: '', solucion: '' }],
    cierre: { titulo: '', texto: '', leyendaQr: 'Escaneá el código', direccion: '' },
  },
});

// Achica la foto en el celular antes de guardarla, así la pantalla la baja rápido.
async function achicar(archivo: File) {
  const img = await createImageBitmap(archivo);
  const k = Math.min(1, 900 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.78);
}

const hoy = () => new Date().toLocaleDateString('sv-SE');
const situacion = (a: Aviso) => (!a.activo ? 'Pausado' : a.desde && hoy() < a.desde ? 'Programado' : a.hasta && hoy() > a.hasta ? 'Vencido' : 'En pantalla');
const TINTE: Record<string, string> = { 'En pantalla': '#1d8a4a', Pausado: '#7a8699', Programado: '#1769c2', Vencido: '#b03a2e' };

const hace = (fecha: string) => {
  const m = Math.round((Date.now() - new Date(fecha).getTime()) / 60000);
  if (m < 6) return 'ahora';
  if (m < 60) return `hace ${m} minutos`;
  if (m < 48 * 60) return `hace ${Math.round(m / 60)} horas`;
  return `hace ${Math.round(m / 1440)} días`;
};

function Formulario({ inicial, onListo }: { inicial: Aviso; onListo: (guardado: boolean) => void }) {
  const [a, setA] = useState(inicial);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const d = a.datos;
  const wa = d.url.startsWith('https://wa.me/');
  const [tipo, setTipo] = useState(wa ? 'wa' : 'web');
  const [web, setWeb] = useState(wa ? '' : d.url);
  const [numero, setNumero] = useState(wa ? d.url.slice(14).split('?')[0] : '');
  const [mensaje, setMensaje] = useState(wa ? decodeURIComponent(d.url.split('text=')[1] ?? '') : '');

  const datos = (x: Partial<Datos>) => setA({ ...a, datos: { ...d, ...x } });
  const paso = (i: number, x: Partial<Paso>) => datos({ pasos: d.pasos.map((p, j) => (j === i ? { ...p, ...x } : p)) });
  const fotos = d.portada.visual?.fotos;

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    let url = web.trim();
    if (tipo === 'wa') {
      let n = numero.replace(/\D/g, '').replace(/^0/, '');
      if (n.length === 10) n = '549' + n;
      if (n.length < 11) return setError('Revisá el número de WhatsApp: característica y número, sin el 15.');
      url = `https://wa.me/${n}${mensaje ? `?text=${encodeURIComponent(mensaje)}` : ''}`;
    } else if (!/^https?:\/\//.test(url)) url = 'https://' + url;
    setGuardando(true);
    const { error } = await supabase!.from('rs_pantalla').upsert({ ...a, datos: { ...d, url } });
    setGuardando(false);
    if (error) return setError(error.message);
    onListo(true);
  };

  const texto = (t: string, v: string, cambiar: (v: string) => void, max: number, obligatorio = true, area = false) => (
    <label className={s.field}>{t}
      {area ? <textarea rows={2} maxLength={max} required={obligatorio} value={v} onChange={(e) => cambiar(e.target.value)} />
        : <input maxLength={max} required={obligatorio} value={v} onChange={(e) => cambiar(e.target.value)} />}
    </label>
  );

  return (
    <form style={{ display: 'flex', flexDirection: 'column', gap: 14 }} onSubmit={guardar}>
      <section className={s.panel}>
        <h2>{inicial.datos.marca || 'Nueva publicidad'}</h2>
        <div className={s.fields}>
          {texto('Nombre del negocio', d.marca, (v) => datos({ marca: v }), 40)}
          <label className={s.field}>Colores
            <select value={d.tema.join()} onChange={(e) => datos({ tema: e.target.value.split(',') })}>
              {COLORES.map(([n, t]) => <option key={n} value={t.join()}>{n}</option>)}
            </select>
          </label>
          <label className={s.field}>Desde (opcional)<input type="date" value={a.desde ?? ''} onChange={(e) => setA({ ...a, desde: e.target.value || null })} /></label>
          <label className={s.field}>Hasta (opcional)<input type="date" value={a.hasta ?? ''} onChange={(e) => setA({ ...a, hasta: e.target.value || null })} /></label>
        </div>
        <div style={{ height: 8, borderRadius: 99, background: `linear-gradient(90deg, ${d.tema.join(', ')})` }} />
      </section>

      <section className={s.panel}>
        <h3>1. Portada</h3>
        {texto('Título grande', d.portada.titulo, (v) => datos({ portada: { ...d.portada, titulo: v } }), 60)}
        {texto('Texto de abajo', d.portada.texto, (v) => datos({ portada: { ...d.portada, texto: v } }), 140, false, true)}
        <label className={s.field}>Foto (opcional)
          <input type="file" accept="image/*" onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try { datos({ portada: { ...d.portada, visual: { fotos: [await achicar(f)] } } }); } catch { setError('No pude leer esa foto. Probá con otra.'); }
          }} />
        </label>
        {fotos && <div className={s.row}>{fotos.map((f, i) => <img key={i} src={f.startsWith('data:') ? f : PANTALLA + f} alt="" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 10 }} />)}<button type="button" className={s.btn} onClick={() => datos({ portada: { ...d.portada, visual: undefined } })}>Quitar fotos</button></div>}
      </section>

      <section className={s.panel}>
        <h3>2. Problemas y soluciones</h3>
        {d.pasos.map((p, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: i ? '1px solid #e2e7ee' : 0, paddingTop: i ? 12 : 0 }}>
            {texto(`Problema ${i + 1}`, p.problema, (v) => paso(i, { problema: v }), 120, true, true)}
            {texto('Cómo lo soluciona', p.solucion, (v) => paso(i, { solucion: v }), 160, true, true)}
            {d.pasos.length > 1 && <div><button type="button" className={s.btn} onClick={() => datos({ pasos: d.pasos.filter((_, j) => j !== i) })}>Quitar este problema</button></div>}
          </div>
        ))}
        <div><button type="button" className={s.btn} onClick={() => datos({ pasos: [...d.pasos, { problema: '', solucion: '' }] })}>+ Otro problema</button></div>
      </section>

      <section className={s.panel}>
        <h3>3. Cierre con código QR</h3>
        <label className={s.field}>El QR lleva a
          <select value={tipo} onChange={(e) => setTipo(e.target.value)}><option value="web">Una página web</option><option value="wa">Un WhatsApp</option></select>
        </label>
        {tipo === 'web' ? texto('Dirección de la página', web, setWeb, 300) : (
          <>
            {texto('Número de WhatsApp (característica y número, sin 15)', numero, setNumero, 20)}
            {texto('Mensaje que ya aparece escrito (opcional)', mensaje, setMensaje, 160, false)}
          </>
        )}
        {texto('Título del cierre', d.cierre.titulo, (v) => datos({ cierre: { ...d.cierre, titulo: v } }), 40)}
        {texto('Texto', d.cierre.texto, (v) => datos({ cierre: { ...d.cierre, texto: v } }), 100, false)}
        {texto('Texto debajo del QR', d.cierre.leyendaQr, (v) => datos({ cierre: { ...d.cierre, leyendaQr: v } }), 40)}
        {texto('Dirección o teléfono que se lee', d.cierre.direccion, (v) => datos({ cierre: { ...d.cierre, direccion: v } }), 50, false)}
      </section>

      {error && <p className={s.error}>{error}</p>}
      <div className={s.saveBar}>
        <button className={`${s.btn} ${s.primary}`} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        <button type="button" className={s.btn} onClick={() => onListo(false)}>Volver sin guardar</button>
      </div>
    </form>
  );
}

export default function Publicidad() {
  const [avisos, setAvisos] = useState<Aviso[] | null>(null);
  const [estado, setEstado] = useState<Estado>(null);
  const [edit, setEdit] = useState<Aviso | null>(null);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    const [a, b] = await Promise.all([
      supabase!.from('rs_pantalla').select('*').order('orden'),
      supabase!.from('rs_pantalla_estado').select('visto, vueltas').maybeSingle(),
    ]);
    setError(a.error?.message ?? '');
    setAvisos((a.data as Aviso[]) ?? []);
    setEstado(b.data as Estado);
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  const aplicar = async (q: PromiseLike<{ error: { message: string } | null }>) => {
    const { error } = await q;
    if (error) return setError(error.message);
    cargar();
  };
  const mover = (i: number, paso: number) => {
    const lista = [...avisos!];
    [lista[i], lista[i + paso]] = [lista[i + paso], lista[i]];
    aplicar(supabase!.from('rs_pantalla').upsert(lista.map((a, j) => ({ ...a, orden: j + 1 }))));
  };

  if (!avisos) return <p className={s.muted}>Cargando…</p>;
  if (edit) return <Formulario inicial={edit} onListo={(ok) => { setEdit(null); if (ok) cargar(); }} />;

  return (
    <>
      <section className={s.panel}>
        <h3>Pantalla del auto</h3>
        <p>{estado ? <>Última conexión: <strong>{hace(estado.visto)}</strong></> : 'La pantalla todavía no se conectó.'}</p>
        <p className={s.muted}>Lo que cambies acá la pantalla lo toma sola en un par de minutos, si tiene internet.</p>
        <div className={s.row}>
          <button className={`${s.btn} ${s.primary}`} onClick={() => setEdit(NUEVO(Math.max(0, ...avisos.map((a) => a.orden)) + 1))}>+ Nueva publicidad</button>
          <a className={s.btn} href={PANTALLA} target="_blank" rel="noopener">Ver cómo se ve</a>
          <button className={s.btn} onClick={cargar}>Actualizar</button>
        </div>
      </section>
      {error && <p className={s.error}>{error}</p>}
      <div className={s.grid}>
        {avisos.map((a, i) => (
          <article key={a.id} className={s.card} style={{ '--estado': TINTE[situacion(a)] } as React.CSSProperties}>
            <span className={s.badge}>{situacion(a)}</span>
            <strong>{a.datos.marca}</strong>
            <span className={s.muted}>{a.datos.portada.titulo}</span>
            <span className={s.muted}>Vueltas completas: {estado?.vueltas?.[a.id] ?? 0}{a.hasta ? ` · hasta ${a.hasta.split('-').reverse().join('/')}` : ''}</span>
            <div className={s.acciones}>
              <button className={s.btn} onClick={() => aplicar(supabase!.from('rs_pantalla').update({ activo: !a.activo }).eq('id', a.id))}>{a.activo ? 'Pausar' : 'Activar'}</button>
              <button className={s.btn} onClick={() => setEdit(a)}>Editar</button>
              <button className={s.btn} aria-label="Mostrar antes" disabled={!i} onClick={() => mover(i, -1)}>↑</button>
              <button className={s.btn} aria-label="Mostrar después" disabled={i === avisos.length - 1} onClick={() => mover(i, 1)}>↓</button>
              <button className={s.btn} onClick={() => { if (window.confirm(`¿Borrar la publicidad de ${a.datos.marca}? No se puede deshacer. Si solo querés sacarla un tiempo, usá Pausar.`)) aplicar(supabase!.from('rs_pantalla').delete().eq('id', a.id)); }}>Borrar</button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
