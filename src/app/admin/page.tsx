'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import s from './admin.module.css';
import Mapa, { COLORES } from './Mapa';
import Visitas from './Visitas';
import Agenda from './Agenda';

type Row = Record<string, any>;
type Campo = { k: string; t: string; tipo?: 'text' | 'number' | 'geo' | 'date' | 'time' | 'datetime-local' | 'area' | 'check' | 'select' | 'puntos' | 'sino'; op?: string[] };

const ESTADOS = ['Nuevo', 'Contactado', 'Visita', 'Presupuesto enviado', 'Aprobado', 'Rechazado', 'En obra', 'Finalizado', 'Cerrado', 'Cancelado'];
const CONTACTO = ['Sin contactar', 'Contactado', 'Respondió', 'Entrevista coordinada', 'Aceptó', 'No le interesa', 'No tiene WhatsApp'];

// El tablero tiene un solo usuario: en la pantalla de ingreso solo se pide la contraseña.
const EMAIL = 'alejandro.agustin.perez@gmail.com';

const PEDIDO: [string, Campo[]][] = [
  ['Pedido', [{ k: 'estado', t: 'Estado', tipo: 'select', op: ESTADOS }, { k: 'urgencia', t: 'Urgencia', tipo: 'select', op: ['Normal', 'Alta'] }, { k: 'cliente_nombre', t: 'Cliente' }, { k: 'cliente_telefono', t: 'Teléfono' }, { k: 'direccion', t: 'Dirección' }, { k: 'zona', t: 'Zona' }, { k: 'problema', t: 'Problema', tipo: 'area' }, { k: 'cuando', t: 'Cuándo le queda bien' }, { k: 'visita', t: 'Visita', tipo: 'datetime-local' }]],
  ['Presupuesto', [{ k: 'presupuesto_fecha', t: 'Presentado el', tipo: 'date' }, { k: 'mano_obra', t: 'Mano de obra ($)', tipo: 'number' }, { k: 'validez', t: 'Validez' }, { k: 'aprobado', t: '¿Aprobado por el cliente?', tipo: 'select', op: ['Pendiente', 'Sí', 'No'] }, { k: 'motivo_rechazo', t: 'Motivo del rechazo' }, { k: 'compra_materiales', t: 'Los materiales los compra', tipo: 'select', op: ['Sin definir', 'Profesional', 'Cliente'] }]],
  ['Obra y pagos', [{ k: 'inicio_prometido', t: 'Inicio prometido', tipo: 'date' }, { k: 'inicio_real', t: 'Inicio real', tipo: 'date' }, { k: 'fin_prometido', t: 'Fin prometido', tipo: 'date' }, { k: 'fin_real', t: 'Fin real', tipo: 'date' }, { k: 'sena', t: 'Seña ($)', tipo: 'number' }, { k: 'medio_pago', t: 'Medio de pago' }, { k: 'comision_pct', t: 'Comisión (%)', tipo: 'number' }, { k: 'comision_cobrada', t: 'Comisión cobrada', tipo: 'check' }, { k: 'garantia_hasta', t: 'Garantía hasta', tipo: 'date' }, { k: 'reclamo', t: 'Reclamo', tipo: 'area' }, { k: 'notas', t: 'Notas', tipo: 'area' }]],
  ['Cumplimiento del profesional', [{ k: 'llego_horario', t: 'Llegó a horario', tipo: 'sino' }, { k: 'presupuesto_a_tiempo', t: 'Presupuestó a tiempo', tipo: 'sino' }, { k: 'termino_en_fecha', t: 'Terminó en fecha', tipo: 'sino' }]],
  ['Puntaje del profesional (se publica)', [{ k: 'p_calidad', t: 'Calidad', tipo: 'puntos' }, { k: 'p_trato', t: 'Trato', tipo: 'puntos' }, { k: 'p_limpieza', t: 'Limpieza', tipo: 'puntos' }, { k: 'p_precio', t: 'Precio', tipo: 'puntos' }]],
  ['Puntaje del cliente (solo lo ves vos)', [{ k: 'c_pago', t: 'Pagó a tiempo', tipo: 'puntos' }, { k: 'c_presencia', t: 'Estuvo en la visita', tipo: 'puntos' }, { k: 'c_acuerdo', t: 'Respetó lo acordado', tipo: 'puntos' }]],
];

const PRO: [string, Campo[]][] = [
  ['Datos', [{ k: 'nombre', t: 'Nombre' }, { k: 'rubro', t: 'Rubro' }, { k: 'telefono', t: 'Teléfono' }, { k: 'zona', t: 'Zona' }, { k: 'direccion', t: 'Dirección' }, { k: 'lat', t: 'Ubicación en el mapa (lat, lng)', tipo: 'geo' }, { k: 'dni_cuit', t: 'DNI o CUIT' }, { k: 'matricula', t: 'Matrícula' }, { k: 'matricula_verificada', t: 'Matrícula verificada', tipo: 'check' }, { k: 'disponibilidad', t: 'Disponibilidad' }]],
  ['Agenda', [{ k: 'agenda_tipo', t: 'Próximo paso', tipo: 'select', op: ['', 'Reunión confirmada', 'Reunión a confirmar', 'Escribirle', 'Esperar respuesta'] }, { k: 'agenda_fecha', t: 'Día', tipo: 'date' }, { k: 'agenda_lugar', t: 'Lugar' }, { k: 'agenda_hora', t: 'Hora', tipo: 'time' }, { k: 'agenda_nota', t: 'Detalle', tipo: 'area' }]],
  ['Contacto', [{ k: 'estado_contacto', t: 'Estado', tipo: 'select', op: CONTACTO }, { k: 'fecha_contacto', t: 'Fecha del mensaje', tipo: 'date' }, { k: 'entrevista', t: 'Entrevista', tipo: 'datetime-local' }, { k: 'notas', t: 'Notas', tipo: 'area' }]],
  ['Ficha pública', [{ k: 'foto_url', t: 'Enlace a la foto' }, { k: 'google_url', t: 'Enlace de Google Maps' }, { k: 'google_puntaje', t: 'Puntaje en Google', tipo: 'number' }, { k: 'google_resenas', t: 'Cantidad de reseñas', tipo: 'number' }, { k: 'autoriza_publicar', t: 'Autorizó publicar sus datos', tipo: 'check' }, { k: 'publicado', t: 'Publicar en la página', tipo: 'check' }]],
];

const COLOR_PEDIDO: Record<string, string> = {
  Nuevo: '#e8760c', Contactado: '#1769c2', Visita: '#7b3fb5', 'Presupuesto enviado': '#0f7c86', Aprobado: '#1d8a4a', Rechazado: '#b03a2e',
  'En obra': '#9a6b00', Finalizado: '#2f6b3a', Cerrado: '#5d6b80', Cancelado: '#3d3d3d',
};
// "0266 15-458-4183" → enlace de WhatsApp argentino (549 + característica + número).
const whatsapp = (tel: string) => {
  let d = (tel ?? '').replace(/\D/g, '').replace(/^0/, '');
  if (d.length === 12 && d.slice(3, 5) === '15') d = d.slice(0, 3) + d.slice(5);
  return d.length === 10 ? `https://wa.me/549${d}` : '';
};
const opciones = (filas: Row[], k: string) => Array.from(new Set(filas.map((f) => f[k]).filter(Boolean))).sort() as string[];

const plata = (n: number) => '$' + Math.round(n || 0).toLocaleString('es-AR');
const local = (v: string) => { const d = new Date(v); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

export default function Admin() {
  const [sesion, setSesion] = useState<boolean | null>(null);
  const [nueva, setNueva] = useState<{ a: string; b: string; aviso: string } | null>(null);
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [vista, setVista] = useState<'agenda' | 'pedidos' | 'pros' | 'mapa' | 'blog'>('agenda');
  const [pedidos, setPedidos] = useState<Row[]>([]);
  const [pros, setPros] = useState<Row[]>([]);
  const [edit, setEdit] = useState<Row | null>(null);
  const [filtro, setFiltro] = useState('');
  const [buscar, setBuscar] = useState('');
  const [rubro, setRubro] = useState('');
  const [zona, setZona] = useState('');

  const cargar = useCallback(async () => {
    if (!supabase) return;
    const [a, b] = await Promise.all([
      supabase.from('rs_pedidos').select('*').order('creado', { ascending: false }),
      supabase.from('rs_profesionales').select('*').order('nombre'),
    ]);
    setError(a.error?.message || b.error?.message || '');
    setPedidos(a.data ?? []);
    setPros(b.data ?? []);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSesion(!!data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, x) => setSesion(!!x));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => { if (sesion) cargar(); }, [sesion, cargar]);

  const prosFiltrados = useMemo(() => pros.filter((p) => (!filtro || p.estado_contacto === filtro) && (!rubro || p.rubro === rubro) && (!zona || p.zona === zona) && `${p.nombre} ${p.rubro} ${p.zona} ${p.telefono}`.toLowerCase().includes(buscar.toLowerCase())), [pros, filtro, rubro, zona, buscar]);

  if (!supabase) return <main className={s.wrap}><h1>Tablero</h1><p>Falta conectar la base de datos.</p></main>;

  if (!sesion) {
    return (
      <main className={s.wrap} style={{ maxWidth: 400 }}>
        <h1>Tablero</h1>
        <form className={s.panel} onSubmit={async (e) => { e.preventDefault(); const { error } = await supabase!.auth.signInWithPassword({ email: EMAIL, password: clave }); setError(error ? 'Contraseña incorrecta.' : ''); }}>
          <input type="email" autoComplete="username" value={EMAIL} readOnly hidden />
          <label className={s.field}>Contraseña<input type="password" autoComplete="current-password" required value={clave} onChange={(e) => setClave(e.target.value)} /></label>
          <button className={`${s.btn} ${s.primary}`}>Entrar</button>
          {error && <p className={s.error}>{error}</p>}
        </form>
      </main>
    );
  }

  const cambiarClave = async (e: React.FormEvent) => {
    e.preventDefault();
    const { a, b } = nueva!;
    if (a !== b) return setNueva({ a, b, aviso: 'Las dos contraseñas no coinciden.' });
    const { error } = await supabase!.auth.updateUser({ password: a });
    setNueva({ a: '', b: '', aviso: error ? `No se pudo cambiar: ${error.message}` : 'Contraseña cambiada. Desde ahora entrás con la nueva.' });
  };

  const tabla = vista === 'pedidos' ? 'rs_pedidos' : 'rs_profesionales';
  const secciones = vista === 'pedidos' ? PEDIDO : PRO;

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, creado, ...datos } = edit!;
    const q = id ? supabase!.from(tabla).update(datos).eq('id', id) : supabase!.from(tabla).insert(datos);
    const { error } = await q;
    if (error) return setError(error.message);
    setEdit(null);
    cargar();
  };

  const poner = (k: string, v: any) => setEdit({ ...edit!, [k]: v });

  const input = (c: Campo) => {
    const v = edit![c.k];
    if (c.tipo === 'check') return <input type="checkbox" checked={!!v} onChange={(e) => poner(c.k, e.target.checked)} />;
    if (c.tipo === 'select') return <select value={v ?? c.op![0]} onChange={(e) => poner(c.k, e.target.value)}>{c.op!.map((o) => <option key={o} value={o}>{o || 'Sin agendar'}</option>)}</select>;
    if (c.tipo === 'sino') return <select value={v == null ? '' : v ? '1' : '0'} onChange={(e) => poner(c.k, e.target.value === '' ? null : e.target.value === '1')}><option value="">Sin dato</option><option value="1">Sí</option><option value="0">No</option></select>;
    if (c.tipo === 'puntos') return <select value={v ?? ''} onChange={(e) => poner(c.k, e.target.value ? Number(e.target.value) : null)}><option value="">Sin puntuar</option>{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select>;
    if (c.tipo === 'area') return <textarea rows={2} value={v ?? ''} onChange={(e) => poner(c.k, e.target.value)} />;
    if (c.tipo === 'datetime-local') return <input type="datetime-local" value={v ? local(v) : ''} onChange={(e) => poner(c.k, e.target.value ? new Date(e.target.value).toISOString() : null)} />;
    // Se pega tal cual lo copia Google Maps: "-33.2976, -66.3096".
    if (c.tipo === 'geo') return <input key={edit!.id ?? 'nuevo'} placeholder="-33.2976, -66.3096" defaultValue={edit!.lat != null ? `${edit!.lat}, ${edit!.lng}` : ''} onChange={(e) => { const m = e.target.value.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/); setEdit({ ...edit!, lat: m ? Number(m[1]) : null, lng: m ? Number(m[2]) : null }); }} />;
    if (c.tipo === 'number') return <input type="number" step="any" min="0" value={v ?? ''} onChange={(e) => poner(c.k, e.target.value === '' ? (['mano_obra', 'sena', 'comision_pct'].includes(c.k) ? 0 : null) : Number(e.target.value))} />;
    return <input type={c.tipo ?? 'text'} required={c.k === 'nombre' || c.k === 'cliente_nombre'} value={v ?? ''} onChange={(e) => poner(c.k, e.target.value || (c.tipo === 'date' || c.tipo === 'time' ? null : ''))} />;
  };

  const materiales: Row[] = edit?.materiales ?? [];
  const totalMat = materiales.reduce((t, m) => t + (Number(m.cantidad) || 0) * (Number(m.precio) || 0), 0);
  const material = (i: number, k: string, v: string) => poner('materiales', materiales.map((m, j) => (j === i ? { ...m, [k]: v } : m)));
  const comision = (p: Row) => (Number(p.mano_obra) * Number(p.comision_pct)) / 100;
  const nombrePro = (id: number) => pros.find((p) => p.id === id)?.nombre ?? 'Sin asignar';
  const lista = pedidos.filter((p) => !filtro || p.estado === filtro);

  const estados = vista === 'pedidos' ? ESTADOS : CONTACTO;
  const colores = vista === 'pedidos' ? COLOR_PEDIDO : COLORES;
  const base: Row[] = vista === 'pedidos' ? pedidos : pros;
  const campoEstado = vista === 'pedidos' ? 'estado' : 'estado_contacto';
  const tinte = (c: string) => ({ '--estado': c } as React.CSSProperties);

  return (
    <main className={s.wrap}>
      <header className={s.header}>
        <div>
          <h1>Panel de gestión</h1>
          <p>Reparaciones Simples del Hogar · San Luis</p>
        </div>
        <div className={s.row}>
          <button className={s.btn} onClick={() => setNueva(nueva ? null : { a: '', b: '', aviso: '' })}>Cambiar contraseña</button>
          <button className={s.btn} onClick={() => supabase!.auth.signOut()}>Salir</button>
        </div>
      </header>
      {error && <p className={s.error}>{error}</p>}
      {nueva && (
        <form className={s.panel} onSubmit={cambiarClave} style={{ maxWidth: 380 }}>
          <p>Es la misma cuenta que usás en MiQuipu: cambia en los dos lados.</p>
          <label className={s.field}>Contraseña nueva<input type="password" autoComplete="new-password" minLength={8} required value={nueva.a} onChange={(e) => setNueva({ ...nueva, a: e.target.value })} /></label>
          <label className={s.field}>Repetila<input type="password" autoComplete="new-password" minLength={8} required value={nueva.b} onChange={(e) => setNueva({ ...nueva, b: e.target.value })} /></label>
          <button className={`${s.btn} ${s.primary}`}>Guardar contraseña</button>
          {nueva.aviso && <p>{nueva.aviso}</p>}
        </form>
      )}
      <nav className={s.nav}>
        {([['agenda', `Agenda (${pros.filter((p) => p.agenda_tipo).length})`], ['pros', `Profesionales (${pros.length})`], ['pedidos', `Trabajos (${pedidos.length})`], ['mapa', 'Mapa'], ['blog', 'Visitas del blog']] as const).map(([v, t]) => (
          <button key={v} className={`${s.navItem} ${vista === v ? s.navOn : ''}`} onClick={() => { setVista(v); setEdit(null); setFiltro(''); }}>{t}</button>
        ))}
      </nav>

      {vista === 'blog' ? <Visitas /> : edit ? (
        <form style={{ display: 'flex', flexDirection: 'column', gap: 14 }} onSubmit={guardar}>
          <div className={s.panel}>
            <h2>{edit.id ? (vista === 'pedidos' ? `Trabajo #${edit.id}` : edit.nombre) : vista === 'pedidos' ? 'Nuevo trabajo' : 'Nuevo profesional'}</h2>
            {vista === 'pedidos' && (
              <label className={s.field}>Profesional asignado
                <select value={edit.profesional_id ?? ''} onChange={(e) => poner('profesional_id', e.target.value ? Number(e.target.value) : null)}>
                  <option value="">Sin asignar</option>
                  {pros.map((p) => <option key={p.id} value={p.id}>{p.nombre} ({p.rubro})</option>)}
                </select>
              </label>
            )}
          </div>
          {secciones.map(([titulo, campos]) => (
            <section key={titulo} className={s.panel}>
              <h3>{titulo}</h3>
              <div className={s.fields}>{campos.map((c) => <label key={c.k} className={s.field}>{c.t}{input(c)}</label>)}</div>
            </section>
          ))}
          {vista === 'pedidos' && (
            <section className={s.panel}>
              <h3>Materiales</h3>
              {materiales.map((m, i) => (
                <div key={i} className={s.row} style={{ flexWrap: 'nowrap' }}>
                  <input aria-label="Material" placeholder="Material" value={m.item} onChange={(e) => material(i, 'item', e.target.value)} />
                  <input aria-label="Cantidad" placeholder="Cant." type="number" min="0" style={{ width: 80 }} value={m.cantidad} onChange={(e) => material(i, 'cantidad', e.target.value)} />
                  <input aria-label="Precio" placeholder="Precio" type="number" min="0" style={{ width: 110 }} value={m.precio} onChange={(e) => material(i, 'precio', e.target.value)} />
                  <button type="button" className={s.btn} aria-label="Quitar material" onClick={() => poner('materiales', materiales.filter((_, j) => j !== i))}>×</button>
                </div>
              ))}
              <div><button type="button" className={s.btn} onClick={() => poner('materiales', [...materiales, { item: '', cantidad: 1, precio: '' }])}>+ Material</button></div>
              <p>Materiales {plata(totalMat)} · Total cliente {plata(Number(edit.mano_obra) + totalMat)} · Saldo {plata(Number(edit.mano_obra) + totalMat - Number(edit.sena))} · <strong>Tu comisión {plata(comision(edit))}</strong></p>
            </section>
          )}
          <div className={s.saveBar}>
            <button className={`${s.btn} ${s.primary}`}>Guardar</button>
            <button type="button" className={s.btn} onClick={() => setEdit(null)}>Volver sin guardar</button>
          </div>
        </form>
      ) : vista === 'agenda' ? (
        <Agenda pros={pros} whatsapp={whatsapp} onAbrir={(p) => { setVista('pros'); setEdit(p); }} onCargar={(p) => { setVista('pros'); setEdit({ ...p, estado_contacto: 'Aceptó' }); }} onListo={async (p) => {
          if (!window.confirm(`¿Sacar de la agenda a ${p.nombre}?`)) return;
          const { error } = await supabase!.from('rs_profesionales').update({ agenda_tipo: null, agenda_fecha: null, agenda_hora: null, agenda_nota: null, agenda_lugar: null }).eq('id', p.id);
          if (error) return setError(error.message);
          cargar();
        }} />
      ) : (
        <>
          <div className={s.chips}>
            <button className={`${s.chip} ${!filtro ? s.chipOn : ''}`} onClick={() => setFiltro('')}>Todos <b>{base.length}</b></button>
            {estados.map((e) => (
              <button key={e} className={`${s.chip} ${filtro === e ? s.chipOn : ''}`} onClick={() => setFiltro(filtro === e ? '' : e)}>
                <i style={{ background: colores[e] }} />{e} <b>{base.filter((f) => f[campoEstado] === e).length}</b>
              </button>
            ))}
          </div>
          <div className={s.toolbar}>
            {vista !== 'pedidos' && (
              <>
                <input aria-label="Buscar" placeholder="Buscar nombre o teléfono" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
                <select aria-label="Rubro" value={rubro} onChange={(e) => setRubro(e.target.value)}><option value="">Todos los rubros</option>{opciones(pros, 'rubro').map((o) => <option key={o}>{o}</option>)}</select>
                <select aria-label="Zona" value={zona} onChange={(e) => setZona(e.target.value)}><option value="">Todas las zonas</option>{opciones(pros, 'zona').map((o) => <option key={o}>{o}</option>)}</select>
              </>
            )}
            {vista !== 'mapa' && <button className={`${s.btn} ${s.primary}`} onClick={() => setEdit(vista === 'pedidos' ? { cliente_nombre: '', problema: '', estado: 'Nuevo', comision_pct: 10, materiales: [] } : { nombre: '', estado_contacto: 'Sin contactar' })}>+ Nuevo {vista === 'pedidos' ? 'trabajo' : 'profesional'}</button>}
          </div>

          {vista === 'mapa' ? (
            <>
              <p className={s.muted}>{prosFiltrados.filter((p) => p.lat != null).length} en el mapa · {prosFiltrados.filter((p) => p.lat == null).length} sin dirección publicada</p>
              <Mapa pros={prosFiltrados as any} onAbrir={(p) => { setVista('pros'); setEdit(p); }} />
            </>
          ) : vista === 'pedidos' ? (
            <>
              <div className={s.kpis}>
                <div className={s.kpi}><small>Comisión por cobrar</small><b>{plata(pedidos.filter((p) => ['Aprobado', 'En obra', 'Finalizado', 'Cerrado'].includes(p.estado) && !p.comision_cobrada).reduce((t, p) => t + comision(p), 0))}</b></div>
              </div>
              <div className={s.grid}>
                {(lista as Row[]).map((r) => (
                  <article key={r.id} className={s.card} style={tinte(COLOR_PEDIDO[r.estado])}>
                    <span className={s.badge}>{r.estado}{r.urgencia === 'Alta' ? ' · Urgente' : ''}</span>
                    <strong>#{r.id} {r.problema}</strong>
                    <span className={s.muted}>Cliente: {r.cliente_nombre}<br />Profesional: {nombrePro(r.profesional_id)}</span>
                    <div className={s.acciones}>
                      {whatsapp(r.cliente_telefono) && <a className={`${s.btn} ${s.wa}`} href={whatsapp(r.cliente_telefono)} target="_blank" rel="noopener">WhatsApp</a>}
                      <button className={s.btn} onClick={() => setEdit(r)}>Ver trabajo</button>
                    </div>
                  </article>
                ))}
              </div>
              {!lista.length && <p className={s.empty}>No hay trabajos en este estado todavía.</p>}
            </>
          ) : (
            <>
              <div className={s.grid}>
                {prosFiltrados.map((r) => (
                  <article key={r.id} className={s.card} style={tinte(COLORES[r.estado_contacto])}>
                    <div className={s.cardTop}>
                      {r.foto_url ? <img className={s.avatar} src={r.foto_url} alt="" /> : <span className={s.avatar} aria-hidden="true">{String(r.nombre).slice(0, 2).toUpperCase()}</span>}
                      <div>
                        <strong>{r.nombre}</strong>
                        <span className={s.muted}>{r.rubro} · {r.zona}</span>
                      </div>
                    </div>
                    <div className={s.row} style={{ justifyContent: 'space-between' }}>
                      <span className={s.badge}>{r.estado_contacto}</span>
                      {r.google_puntaje ? <span className={s.stars}>★ {Number(r.google_puntaje).toFixed(1)} · {r.google_resenas ?? 0} reseñas</span> : <span className={s.muted}>Sin reseñas</span>}
                    </div>
                    <span className={s.muted}>{r.telefono || 'Sin teléfono'}</span>
                    {r.notas && <span className={s.notas}>{r.notas}</span>}
                    <div className={s.acciones}>
                      {whatsapp(r.telefono) && <a className={`${s.btn} ${s.wa}`} href={whatsapp(r.telefono)} target="_blank" rel="noopener">WhatsApp</a>}
                      {r.google_url && <a className={s.btn} href={r.google_url} target="_blank" rel="noopener">Maps</a>}
                      <button className={s.btn} onClick={() => setEdit(r)}>Ficha</button>
                    </div>
                  </article>
                ))}
              </div>
              {!prosFiltrados.length && <p className={s.empty}>No hay profesionales con esos filtros.</p>}
            </>
          )}
        </>
      )}
    </main>
  );
}
