'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import styles from './page.module.css';

const WHATSAPP = '5492665066606';

type Comentario = { autor: string; texto: string };
type Pro = {
  id: number; nombre: string; rubro: string; zona: string; disponibilidad: string | null; matricula_verificada: boolean; foto_url: string | null;
  google_url: string | null; google_puntaje: number | null; google_resenas: number | null; google_comentarios: Comentario[] | null;
  trabajos: number; puntaje: number | null; cumplimiento: number | null;
};

// clave: palabras que se buscan dentro del rubro de cada profesional
const RUBROS = [
  { nombre: 'Electricista', icono: '⚡', claves: ['electric'] },
  { nombre: 'Gasista', icono: '🔥', claves: ['gas'] },
  { nombre: 'Plomero', icono: '🚰', claves: ['plom', 'sanitar'] },
  { nombre: 'Cerrajero', icono: '🔑', claves: ['cerraj'] },
  { nombre: 'Albañil', icono: '🧱', claves: ['alban', 'construc', 'maestro'] },
  { nombre: 'Pintor', icono: '🎨', claves: ['pint'] },
  { nombre: 'Aire y refrigeración', icono: '❄️', claves: ['refriger', 'aire', 'climat'] },
  { nombre: 'Carpintero', icono: '🪚', claves: ['carpint', 'mueble'] },
  { nombre: 'Otro', icono: '🛠️', claves: [] as string[] },
];

const limpiar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function Turno() {
  const [pros, setPros] = useState<Pro[]>([]);
  const [rubro, setRubro] = useState<(typeof RUBROS)[number] | null>(null);
  const [pro, setPro] = useState<Pro | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [f, setF] = useState({ nombre: '', telefono: '', direccion: '', cuando: '' });

  useEffect(() => {
    supabase?.rpc('rs_directorio').then(({ data }) => { if (data) setPros(data as Pro[]); });
  }, []);

  const opciones = rubro
    ? pros.filter((p) => rubro.claves.some((c) => limpiar(p.rubro).includes(c)))
    : [];

  const elegirRubro = (r: (typeof RUBROS)[number]) => {
    setRubro(r);
    setPro(null);
    setAbierto(false);
    setTimeout(() => document.getElementById('opciones')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const pedir = (p: Pro | null) => { setPro(p); setAbierto(true); };

  useEffect(() => {
    if (!abierto) return;
    const cerrar = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false); };
    window.addEventListener('keydown', cerrar);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', cerrar); document.body.style.overflow = ''; };
  }, [abierto]);

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rubro) return;
    const texto = [
      pro ? `Hola, quiero solicitar turno con ${pro.nombre} (${rubro.nombre.toLowerCase()}).` : `Hola, necesito un ${rubro.nombre.toLowerCase()}.`,
      `Nombre: ${f.nombre}`,
      f.telefono && `Teléfono: ${f.telefono}`,
      `Dirección: ${f.direccion}`,
      f.cuando && `Cuándo me queda bien: ${f.cuando}`,
    ].filter(Boolean).join('\n');
    // El pedido queda guardado en el tablero; el WhatsApp se abre aunque el guardado falle.
    supabase?.rpc('rs_pedir_turno', {
      nombre: f.nombre, telefono: f.telefono, direccion: f.direccion, cuando: f.cuando,
      problema: `Necesita: ${rubro.nombre}${pro ? ` (turno con ${pro.nombre})` : ''}`,
      profesional: pro?.id ?? null,
    }).then(() => {});
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
    setAbierto(false);
  };

  const campo = (k: keyof typeof f, label: string, required = false) => (
    <label className={styles.field}>
      {label}
      <input maxLength={100} required={required} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
    </label>
  );

  const estrellas = (n: number) => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
  const num = (n: number) => String(n).replace('.', ',');

  return (
    <>
      <h2 className={styles.paso}>1. ¿Qué profesional necesitás?</h2>
      <div className={styles.rubros}>
        {RUBROS.map((r) => (
          <button
            key={r.nombre}
            type="button"
            className={`${styles.rubro} ${rubro?.nombre === r.nombre ? styles.rubroActivo : ''}`}
            onClick={() => elegirRubro(r)}
          >
            <span className={styles.rubroIcono}>{r.icono}</span>
            {r.nombre}
          </button>
        ))}
      </div>

      {rubro && (
        <>
          <h2 id="opciones" className={styles.paso}>
            2. {opciones.length > 0 ? `${rubro.nombre}${opciones.length > 1 ? 's' : ''} disponible${opciones.length > 1 ? 's' : ''}` : 'Lo coordinamos nosotros'}
          </h2>

          {opciones.map((p) => {
            const servicios = p.rubro.split(',').map((x) => x.trim()).filter(Boolean);
            const comentarios = (p.google_comentarios || []).slice(0, 3);
            return (
              <article key={p.id} className={styles.ficha}>
                <div className={styles.fichaTop}>
                  {p.foto_url
                    ? <img src={p.foto_url} alt={`Foto de ${p.nombre}`} className={styles.fichaFoto} />
                    : <span className={styles.fichaFoto}>{p.nombre.charAt(0)}</span>}
                  <div className={styles.fichaTitulo}>
                    <h3>{p.nombre}</h3>
                    <p className={styles.fichaRubro}>{rubro.icono} {rubro.nombre}</p>
                    {p.google_puntaje ? (
                      <p className={styles.fichaPuntaje}>
                        <span className={styles.estrellas} aria-hidden="true">{estrellas(p.google_puntaje)}</span>{' '}
                        <b>{num(p.google_puntaje)}</b> en Google{p.google_resenas ? ` · ${p.google_resenas} opiniones` : ''}
                      </p>
                    ) : null}
                    <p className={styles.nuevo}>
                      {p.trabajos > 0 && p.puntaje
                        ? `★ ${num(p.puntaje)} de nuestros clientes (${p.trabajos} trabajos)${p.cumplimiento != null ? ` · Cumplimiento ${p.cumplimiento}%` : ''}`
                        : 'Nuevo en Reparaciones Simples'}
                    </p>
                  </div>
                </div>

                <div className={styles.chips}>
                  {servicios.map((x) => <span key={x}>{x}</span>)}
                </div>

                <dl className={styles.datos}>
                  {p.zona && (<><dt>📍 Zonas</dt><dd>{p.zona}</dd></>)}
                  {p.disponibilidad && (<><dt>🕐 Atiende</dt><dd>{p.disponibilidad}</dd></>)}
                  {p.matricula_verificada && (<><dt>✓ Matrícula</dt><dd>Verificada</dd></>)}
                </dl>

                {comentarios.length > 0 && (
                  <div className={styles.comentarios}>
                    <h4>Lo que dicen en Google</h4>
                    {comentarios.map((c, i) => (
                      <blockquote key={i}>
                        <p>“{c.texto}”</p>
                        <cite>— {c.autor}</cite>
                      </blockquote>
                    ))}
                    {p.google_url && <a href={p.google_url} target="_blank" rel="noopener noreferrer" className={styles.footerLink}>Ver todas las opiniones en Google →</a>}
                  </div>
                )}

                <button type="button" className={`${styles.button} ${styles.buttonOrange}`} onClick={() => pedir(p)}>
                  Solicitar turno
                </button>
              </article>
            );
          })}

          {opciones.length === 0 && (
            <div className={styles.card}>
              <p>Todavía no tenemos {rubro.nombre.toLowerCase()} publicados en la web. Mandanos el pedido y te conseguimos uno de la zona.</p>
              <button type="button" className={`${styles.button} ${styles.buttonOrange}`} onClick={() => pedir(null)}>
                Pedir {rubro.nombre.toLowerCase()} por WhatsApp
              </button>
            </div>
          )}
        </>
      )}

      {abierto && rubro && (
        <div className={styles.fondo} onClick={() => setAbierto(false)}>
          <form className={styles.modal} role="dialog" aria-modal="true" aria-label="Solicitar turno" onClick={(e) => e.stopPropagation()} onSubmit={enviar}>
            <button type="button" className={styles.cerrar} aria-label="Cerrar" onClick={() => setAbierto(false)}>×</button>
            <h2 className={styles.planName}>{pro ? `Turno con ${pro.nombre}` : `Pedí tu ${rubro.nombre.toLowerCase()}`}</h2>
            <p>Dejanos tus datos y seguimos por WhatsApp: ahí coordinamos el turno.</p>
            {campo('nombre', 'Tu nombre', true)}
            {campo('telefono', 'Tu teléfono')}
            {campo('direccion', 'Dirección y barrio', true)}
            {campo('cuando', 'Cuándo te queda bien')}
            <button type="submit" className={`${styles.button} ${styles.buttonOrange}`}>Enviar al WhatsApp →</button>
            <p className={styles.legal}>Usamos estos datos para coordinar la visita. <a href="/politica-de-privacidad" className={styles.footerLink}>Política de privacidad</a></p>
          </form>
        </div>
      )}
    </>
  );
}
