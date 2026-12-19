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

const URGENCIAS = [
  { id: 'urgente', icono: '🚨', titulo: 'Es urgente', detalle: 'Lo necesito hoy o lo antes posible', cuando: 'Urgente: lo antes posible', nivel: 'Alta' },
  { id: 'pronto', icono: '📅', titulo: 'En los próximos días', detalle: 'Puedo esperar unos días', cuando: 'En los próximos días', nivel: 'Normal' },
  { id: 'programar', icono: '🗓️', titulo: 'Quiero programarlo', detalle: 'Sin apuro, coordinamos una fecha', cuando: 'Puede programarse', nivel: 'Normal' },
] as const;

const limpiar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function Turno() {
  const [pros, setPros] = useState<Pro[]>([]);
  const [rubro, setRubro] = useState<(typeof RUBROS)[number] | null>(null);
  const [pro, setPro] = useState<Pro | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [f, setF] = useState({ nombre: '', telefono: '', direccion: '' });
  const [urg, setUrg] = useState<(typeof URGENCIAS)[number]['id']>('pronto');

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
    const u = URGENCIAS.find((x) => x.id === urg)!;
    const texto = [
      pro ? `Hola, quiero solicitar turno con ${pro.nombre} (${rubro.nombre.toLowerCase()}).` : `Hola, necesito un ${rubro.nombre.toLowerCase()}.`,
      `Nombre: ${f.nombre}`,
      f.telefono && `Teléfono: ${f.telefono}`,
      `Dirección: ${f.direccion}`,
      `Urgencia: ${u.icono} ${u.titulo} (${u.detalle.toLowerCase()})`,
    ].filter(Boolean).join('\n');
    // El pedido queda guardado en el tablero; el WhatsApp se abre aunque el guardado falle.
    supabase?.rpc('rs_pedir_turno', {
      nombre: f.nombre, telefono: f.telefono, direccion: f.direccion, cuando: u.cuando, urgencia: u.nivel,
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

          {opciones.map((p, idx) => {
            const servicios = p.rubro.split(',').map((x) => x.trim()).filter(Boolean);
            const comentarios = (p.google_comentarios || []).slice(0, 3);
            const destacado = (p.google_puntaje ?? 0) >= 4.5 && (p.google_resenas ?? 0) >= 10;
            const pct = p.google_puntaje ? Math.min(100, (p.google_puntaje / 5) * 100) : 0;
            return (
              <article key={p.id} className={styles.ficha} style={{ animationDelay: `${idx * 0.08}s` }}>
                <header className={styles.portada}>
                  <span className={styles.portadaIcono} aria-hidden="true">{rubro.icono}</span>
                  <div className={styles.insignias}>
                    <span className={styles.insignia}>{rubro.icono} {rubro.nombre}</span>
                    {p.matricula_verificada && <span className={`${styles.insignia} ${styles.insigniaVerde}`}>✓ Matrícula verificada</span>}
                    {destacado && <span className={`${styles.insignia} ${styles.insigniaOro}`}>★ Muy bien valorado</span>}
                  </div>
                </header>

                <div className={styles.cuerpo}>
                  <div className={styles.identidad}>
                    {p.foto_url
                      ? <img src={p.foto_url} alt={`Foto de ${p.nombre}`} className={styles.fichaFoto} />
                      : <span className={styles.fichaFoto}>{p.nombre.charAt(0)}</span>}
                    <div className={styles.identidadTexto}>
                      <h3>{p.nombre}</h3>
                      <p>San Luis{p.disponibilidad ? ` · ${p.disponibilidad}` : ''}</p>
                    </div>
                  </div>

                  <div className={styles.stats}>
                    <div className={styles.stat}>
                      <b>{p.google_puntaje ? num(p.google_puntaje) : '—'}</b>
                      <span className={styles.estrellasRel} style={{ ['--pct' as string]: `${pct}%` }} aria-hidden="true">★★★★★</span>
                      <small>Google</small>
                    </div>
                    <div className={styles.stat}>
                      <b>{p.google_resenas ?? 0}</b>
                      <small>opiniones</small>
                    </div>
                    <div className={styles.stat}>
                      <b>{p.trabajos > 0 ? p.trabajos : 'Nuevo'}</b>
                      <small>{p.trabajos > 0 ? 'trabajos con nosotros' : 'con nosotros'}</small>
                    </div>
                  </div>
                  {p.trabajos > 0 && p.puntaje && (
                    <p className={styles.nuestros}>★ {num(p.puntaje)} de nuestros clientes{p.cumplimiento != null ? ` · Cumplimiento ${p.cumplimiento}%` : ''}</p>
                  )}

                  <div>
                    <h4 className={styles.seccion}>Qué hace</h4>
                    <ul className={styles.servicios}>
                      {servicios.map((x) => <li key={x}>{x}</li>)}
                    </ul>
                  </div>

                  {p.zona && (
                    <div className={styles.fila}>
                      <span className={styles.filaIcono} aria-hidden="true">📍</span>
                      <div><h4 className={styles.seccion}>Zonas</h4><p>{p.zona}</p></div>
                    </div>
                  )}
                  {p.disponibilidad && (
                    <div className={styles.fila}>
                      <span className={styles.filaIcono} aria-hidden="true">🕐</span>
                      <div><h4 className={styles.seccion}>Atención</h4><p>{p.disponibilidad}</p></div>
                    </div>
                  )}

                  {comentarios.length > 0 && (
                    <div>
                      <h4 className={styles.seccion}>Lo que dicen sus clientes en Google</h4>
                      <div className={styles.carrusel}>
                        {comentarios.map((c, i) => (
                          <blockquote key={i} className={styles.opinion}>
                            <span className={styles.comillas} aria-hidden="true">“</span>
                            <p>{c.texto}</p>
                            <footer>
                              <span className={styles.estrellasFijas} aria-hidden="true">★★★★★</span> <cite>{c.autor}</cite>
                            </footer>
                          </blockquote>
                        ))}
                      </div>
                      {p.google_url && <a href={p.google_url} target="_blank" rel="noopener noreferrer" className={styles.footerLink}>Ver las {p.google_resenas ?? ''} opiniones en Google →</a>}
                    </div>
                  )}

                  <div className={styles.accion}>
                    <button type="button" className={styles.cta} onClick={() => pedir(p)}>
                      Solicitar turno <span aria-hidden="true">→</span>
                    </button>
                    <small>Sin costo para vos · coordinamos por WhatsApp</small>
                  </div>
                </div>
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
            <fieldset className={styles.urgencias}>
              <legend>¿Qué tan urgente es?</legend>
              {URGENCIAS.map((u) => (
                <label key={u.id} className={`${styles.urgencia} ${urg === u.id ? styles.urgenciaOn : ''} ${u.id === 'urgente' ? styles.urgenciaAlta : ''}`}>
                  <input type="radio" name="urgencia" value={u.id} checked={urg === u.id} onChange={() => setUrg(u.id)} />
                  <span className={styles.urgIcono} aria-hidden="true">{u.icono}</span>
                  <span><b>{u.titulo}</b><small>{u.detalle}</small></span>
                </label>
              ))}
            </fieldset>
            <button type="submit" className={`${styles.button} ${styles.buttonOrange}`}>Enviar al WhatsApp →</button>
            <p className={styles.legal}>Usamos estos datos para coordinar la visita. <a href="/politica-de-privacidad" className={styles.footerLink}>Política de privacidad</a></p>
          </form>
        </div>
      )}
    </>
  );
}
