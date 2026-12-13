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

export default function Turno() {
  const [pros, setPros] = useState<Pro[]>([]);
  const [pro, setPro] = useState<Pro | null>(null);
  const [f, setF] = useState({ nombre: '', telefono: '', direccion: '', problema: '', cuando: '' });

  useEffect(() => {
    supabase?.rpc('rs_directorio').then(({ data }) => { if (data) setPros(data as Pro[]); });
  }, []);

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    const texto = [
      'Hola, quiero pedir un turno.',
      pro ? `Profesional: ${pro.nombre} (${pro.rubro})` : '',
      `Nombre: ${f.nombre}`,
      f.telefono && `Teléfono: ${f.telefono}`,
      `Dirección: ${f.direccion}`,
      `Problema: ${f.problema}`,
      f.cuando && `Cuándo me queda bien: ${f.cuando}`,
    ].filter(Boolean).join('\n');
    // El pedido queda guardado en el tablero; el WhatsApp se abre aunque el guardado falle.
    supabase?.rpc('rs_pedir_turno', { ...f, profesional: pro?.id ?? null }).then(() => {});
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  };

  const campo = (k: keyof typeof f, label: string, required = false, area = false) => (
    <label className={styles.field}>
      {label}
      {area
        ? <textarea rows={3} maxLength={1000} required={required} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
        : <input maxLength={100} required={required} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />}
    </label>
  );

  return (
    <>
      {pros.length > 0 && (
        <div className={styles.grid} style={{ marginBottom: 32 }}>
          {pros.map((p) => (
            <article key={p.id} className={styles.card}>
              <div className={styles.proTop}>
                {p.foto_url ? <img src={p.foto_url} alt={`Foto de ${p.nombre}`} className={styles.foto} /> : <span className={styles.foto}>{p.nombre.charAt(0)}</span>}
                <div>
                  <h3>{p.nombre}</h3>
                  <p>{p.rubro} · {p.zona}</p>
                </div>
              </div>
              {p.matricula_verificada && <p>✓ Matrícula verificada</p>}
              {p.google_puntaje && p.google_url && (
                <p><a href={p.google_url} target="_blank" rel="noopener noreferrer" className={styles.footerLink}>★ {p.google_puntaje} en Google ({p.google_resenas})</a></p>
              )}
              <p>{p.trabajos > 0 && p.puntaje ? `★ ${p.puntaje} de nuestros clientes (${p.trabajos} trabajos)` : 'Nuevo en Reparaciones Simples'}</p>
              {p.trabajos > 0 && p.cumplimiento != null && <p>Cumplimiento: {p.cumplimiento}%</p>}
              <button type="button" className={`${styles.button} ${styles.buttonOrange}`} onClick={() => { setPro(p); document.getElementById('turno')?.scrollIntoView({ behavior: 'smooth' }); }}>
                Solicitar turno
              </button>
            </article>
          ))}
        </div>
      )}

      <form id="turno" className={styles.card} onSubmit={enviar}>
        <h2 className={styles.planName}>{pro ? `Turno con ${pro.nombre}` : 'Pedí un profesional'}</h2>
        <p>Contanos qué pasa y coordinamos por WhatsApp quién va a tu casa.</p>
        {campo('nombre', 'Tu nombre', true)}
        {campo('telefono', 'Tu teléfono')}
        {campo('direccion', 'Dirección y barrio', true)}
        {campo('problema', 'Qué problema tenés', true, true)}
        {campo('cuando', 'Cuándo te queda bien')}
        <button type="submit" className={`${styles.button} ${styles.buttonOrange}`}>Enviar por WhatsApp →</button>
        <p className={styles.legal}>Usamos estos datos para coordinar la visita. <a href="/politica-de-privacidad" className={styles.footerLink}>Política de privacidad</a></p>
      </form>
    </>
  );
}
