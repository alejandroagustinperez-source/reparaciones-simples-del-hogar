'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import styles from './page.module.css';

const WHATSAPP = '5492665066606';

type Pro = {
  id: number; nombre: string; rubro: string; zona: string; matricula_verificada: boolean; foto_url: string | null;
  google_url: string | null; google_puntaje: number | null; google_resenas: number | null;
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
    setTimeout(() => document.getElementById('opciones')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rubro) return;
    const texto = [
      `Hola, necesito un ${rubro.nombre.toLowerCase()}.`,
      pro ? `Me interesa: ${pro.nombre}` : '',
      `Nombre: ${f.nombre}`,
      f.telefono && `Teléfono: ${f.telefono}`,
      `Dirección: ${f.direccion}`,
      f.cuando && `Cuándo me queda bien: ${f.cuando}`,
    ].filter(Boolean).join('\n');
    // El pedido queda guardado en el tablero; el WhatsApp se abre aunque el guardado falle.
    supabase?.rpc('rs_pedir_turno', {
      nombre: f.nombre, telefono: f.telefono, direccion: f.direccion, cuando: f.cuando,
      problema: `Necesita: ${rubro.nombre}${pro ? ` (eligió a ${pro.nombre})` : ''}`,
      profesional: pro?.id ?? null,
    }).then(() => {});
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  };

  const campo = (k: keyof typeof f, label: string, required = false) => (
    <label className={styles.field}>
      {label}
      <input maxLength={100} required={required} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
    </label>
  );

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
            2. {opciones.length > 0 ? `${rubro.nombre}: elegí uno (o dejá que lo asignemos nosotros)` : 'Listo, lo coordinamos nosotros'}
          </h2>
          {opciones.length > 0 ? (
            <div className={styles.grid}>
              {opciones.map((p) => (
                <article key={p.id} className={`${styles.card} ${pro?.id === p.id ? styles.cardFeatured : ''}`}>
                  <div className={styles.proTop}>
                    {p.foto_url
                      ? <img src={p.foto_url} alt={`Foto de ${p.nombre}`} className={styles.foto} />
                      : <span className={styles.foto}>{p.nombre.charAt(0)}</span>}
                    <div>
                      <h3>{p.nombre}</h3>
                      <p>{p.rubro}{p.zona ? ` · ${p.zona}` : ''}</p>
                    </div>
                  </div>
                  {p.matricula_verificada && <p>✓ Matrícula verificada</p>}
                  <p>
                    {p.trabajos > 0 && p.puntaje
                      ? `★ ${p.puntaje} de nuestros clientes (${p.trabajos} trabajos)`
                      : <span className={styles.nuevo}>Nuevo en Reparaciones Simples</span>}
                  </p>
                  {p.trabajos > 0 && p.cumplimiento != null && <p>Cumplimiento: {p.cumplimiento}%</p>}
                  {p.google_puntaje && (
                    <p>
                      ★ {p.google_puntaje} en Google{p.google_resenas ? ` (${p.google_resenas} opiniones)` : ''}
                      {p.google_url && <> · <a href={p.google_url} target="_blank" rel="noopener noreferrer" className={styles.footerLink}>Ver comentarios en Google</a></>}
                    </p>
                  )}
                  <button
                    type="button"
                    className={`${styles.button} ${pro?.id === p.id ? styles.buttonNavy : styles.buttonOrange}`}
                    onClick={() => { setPro(pro?.id === p.id ? null : p); }}
                  >
                    {pro?.id === p.id ? '✓ Elegido (tocá para quitar)' : 'Elegir a este profesional'}
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <p className={styles.legal}>
              Todavía no tenemos {rubro.nombre.toLowerCase()} publicados en la web. Mandanos el pedido y te conseguimos uno de la zona.
            </p>
          )}

          <form className={styles.card} style={{ marginTop: 24 }} onSubmit={enviar}>
            <h2 className={styles.planName}>
              3. {pro ? `Pedí turno con ${pro.nombre}` : `Pedí tu ${rubro.nombre.toLowerCase()}`}
            </h2>
            <p>Dejanos tus datos y seguimos por WhatsApp: ahí coordinamos el turno con el profesional.</p>
            {campo('nombre', 'Tu nombre', true)}
            {campo('telefono', 'Tu teléfono')}
            {campo('direccion', 'Dirección y barrio', true)}
            {campo('cuando', 'Cuándo te queda bien')}
            <button type="submit" className={`${styles.button} ${styles.buttonOrange}`}>Enviar al WhatsApp →</button>
            <p className={styles.legal}>Usamos estos datos para coordinar la visita. <a href="/politica-de-privacidad" className={styles.footerLink}>Política de privacidad</a></p>
          </form>
        </>
      )}
    </>
  );
}
