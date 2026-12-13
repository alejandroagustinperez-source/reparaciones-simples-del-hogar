'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import s from './admin.module.css';

type Fila = { clave: string; n: number };
type Resumen = { total: number; notas: Fila[]; paises: Fila[]; provincias: Fila[]; ciudades: { ciudad: string; region: string; n: number }[] };

const PROVINCIAS: Record<string, string> = {
  A: 'Salta', B: 'Buenos Aires', C: 'Ciudad de Buenos Aires', D: 'San Luis', E: 'Entre Ríos', F: 'La Rioja', G: 'Santiago del Estero', H: 'Chaco',
  J: 'San Juan', K: 'Catamarca', L: 'La Pampa', M: 'Mendoza', N: 'Misiones', P: 'Formosa', Q: 'Neuquén', R: 'Río Negro', S: 'Santa Fe', T: 'Tucumán',
  U: 'Chubut', V: 'Tierra del Fuego', W: 'Corrientes', X: 'Córdoba', Y: 'Jujuy', Z: 'Santa Cruz',
};
const pais = (c: string) => { try { return c ? new Intl.DisplayNames(['es'], { type: 'region' }).of(c) ?? c : 'Sin dato'; } catch { return c; } };
const titulo = (slug: string) => { const t = slug.replace(/-/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };
const buscar = (lugar: string) => `https://www.google.com/maps/search/${encodeURIComponent(`plomero gasista electricista en ${lugar}, Argentina`)}`;
const nota = (slug: string) => `https://blog.reparacionessimplesdelhogar.com.ar/blog/${slug}`;

// Foto fija de Search Console (16 meses). Google informa país y página, no provincia.
const GOOGLE = {
  al: '13/12/2026', clics: 204, impresiones: 28600,
  notas: [['ventilador-no-gira', 33], ['extractor-aire-bano-ruido', 32], ['arreglar-zocalo-despegado', 25], ['instalar-rejilla-ventilacion-bano', 25], ['hornalla-no-prende-bien', 24], ['termotanque-no-calienta-agua', 12], ['metales-bano-se-oxidan', 12], ['nivelar-mueble-suelo-irregular', 7]] as [string, number][],
  paises: [['Argentina', 117], ['España', 43], ['Chile', 10], ['México', 6], ['Perú', 6], ['Uruguay', 5], ['Colombia', 5], ['Ecuador', 3]] as [string, number][],
};

function Barras({ titulo: t, filas, vacio }: { titulo: string; filas: { nombre: string; n: number; href?: string; accion?: string }[]; vacio: string }) {
  const max = Math.max(1, ...filas.map((f) => f.n));
  return (
    <section className={s.panel}>
      <h3>{t}</h3>
      {!filas.length && <p className={s.muted}>{vacio}</p>}
      {filas.map((f) => (
        <div key={f.nombre} className={s.barra}>
          <div className={s.barraTexto}>
            <span>{f.nombre}</span>
            {f.href && <a href={f.href} target="_blank" rel="noopener">{f.accion}</a>}
            <strong>{f.n.toLocaleString('es-AR')}</strong>
          </div>
          <div className={s.pista}><i style={{ width: `${(f.n / max) * 100}%` }} /></div>
        </div>
      ))}
    </section>
  );
}

export default function Visitas() {
  const [dias, setDias] = useState(30);
  const [r, setR] = useState<Resumen | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let vigente = true;
    supabase.rpc('rs_resumen_visitas', { p_dias: dias }).then(({ data, error }) => {
      if (!vigente) return;
      setError(error?.message ?? '');
      setR(data as Resumen | null);
    });
    return () => { vigente = false; };
  }, [dias]);

  const vacio = 'Todavía no hay visitas registradas en este período.';
  return (
    <>
      <div className={s.chips}>
        {[7, 30, 90, 365].map((d) => <button key={d} className={`${s.chip} ${dias === d ? s.chipOn : ''}`} onClick={() => setDias(d)}>{d === 365 ? '1 año' : `${d} días`}</button>)}
      </div>
      {error && <p className={s.error}>{error}</p>}
      <div className={s.kpis}>
        <div className={s.kpi}><small>Visitas a las notas</small><b>{r?.total ?? '…'}</b></div>
        <div className={s.kpi}><small>Provincia principal</small><b>{r?.provincias?.[0] ? PROVINCIAS[r.provincias[0].clave] ?? r.provincias[0].clave : '—'}</b></div>
        <div className={s.kpi}><small>Nota más vista</small><b className={s.kpiLargo}>{r?.notas?.[0] ? titulo(r.notas[0].clave) : '—'}</b></div>
      </div>
      <div className={s.dos}>
        <Barras titulo="Notas más vistas" vacio={vacio} filas={(r?.notas ?? []).map((f) => ({ nombre: titulo(f.clave), n: f.n, href: nota(f.clave), accion: 'Ver nota' }))} />
        <Barras titulo="Provincias" vacio={vacio} filas={(r?.provincias ?? []).map((f) => { const p = PROVINCIAS[f.clave] ?? f.clave; return { nombre: p, n: f.n, href: buscar(p), accion: 'Buscar profesionales' }; })} />
        <Barras titulo="Ciudades" vacio={vacio} filas={(r?.ciudades ?? []).map((f) => { const l = `${f.ciudad}, ${PROVINCIAS[f.region] ?? f.region}`; return { nombre: l, n: f.n, href: buscar(l), accion: 'Buscar profesionales' }; })} />
        <Barras titulo="Países" vacio={vacio} filas={(r?.paises ?? []).map((f) => ({ nombre: pais(f.clave) ?? f.clave, n: f.n }))} />
      </div>
      <h2>Historial de Google al {GOOGLE.al}</h2>
      <p className={s.muted}>{GOOGLE.clics} clics y {GOOGLE.impresiones.toLocaleString('es-AR')} apariciones en 16 meses. Es una foto fija y no trae provincias.</p>
      <div className={s.dos}>
        <Barras titulo="Notas con más clics" vacio="" filas={GOOGLE.notas.map(([c, n]) => ({ nombre: titulo(c), n, href: nota(c), accion: 'Ver nota' }))} />
        <Barras titulo="Clics por país" vacio="" filas={GOOGLE.paises.map(([nombre, n]) => ({ nombre, n }))} />
      </div>
    </>
  );
}
