-- Turnos con profesionales. Correr una vez en el editor SQL de Supabase.
-- No incluye datos de personas.
create table if not exists public.rs_admins (user_id uuid primary key references auth.users(id) on delete cascade);

create or replace function public.rs_es_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from rs_admins where user_id = auth.uid()) $$;

create table if not exists public.rs_profesionales (
  id bigint generated always as identity primary key,
  nombre text not null,
  rubro text not null default '',
  telefono text default '',
  zona text default '',
  direccion text default '',
  dni_cuit text default '',
  matricula text default '',
  matricula_verificada boolean not null default false,
  foto_url text default '',
  google_url text default '',
  google_puntaje numeric(2,1),
  google_resenas int,
  disponibilidad text default '',
  estado_contacto text not null default 'Sin contactar',
  fecha_contacto date,
  entrevista timestamptz,
  autoriza_publicar boolean not null default false,
  publicado boolean not null default false,
  notas text default '',
  creado timestamptz not null default now()
);

-- Ubicación para la pestaña Mapa del tablero (solo la ve el administrador).
alter table public.rs_profesionales add column if not exists lat double precision, add column if not exists lng double precision;

create table if not exists public.rs_pedidos (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  cliente_nombre text not null,
  cliente_telefono text default '',
  direccion text default '',
  zona text default '',
  problema text not null,
  cuando text default '',
  urgencia text not null default 'Normal',
  profesional_id bigint references public.rs_profesionales(id) on delete set null,
  estado text not null default 'Nuevo',
  visita timestamptz,
  presupuesto_fecha date,
  mano_obra numeric not null default 0,
  validez text default '',
  aprobado text not null default 'Pendiente',
  motivo_rechazo text default '',
  materiales jsonb not null default '[]',
  compra_materiales text not null default 'Sin definir',
  inicio_prometido date,
  inicio_real date,
  fin_prometido date,
  fin_real date,
  sena numeric not null default 0,
  medio_pago text default '',
  comision_pct numeric not null default 10,
  comision_cobrada boolean not null default false,
  garantia_hasta date,
  reclamo text default '',
  llego_horario boolean,
  presupuesto_a_tiempo boolean,
  termino_en_fecha boolean,
  p_calidad int check (p_calidad between 1 and 5),
  p_trato int check (p_trato between 1 and 5),
  p_limpieza int check (p_limpieza between 1 and 5),
  p_precio int check (p_precio between 1 and 5),
  c_pago int check (c_pago between 1 and 5),
  c_presencia int check (c_presencia between 1 and 5),
  c_acuerdo int check (c_acuerdo between 1 and 5),
  notas text default ''
);

alter table public.rs_admins enable row level security;
alter table public.rs_profesionales enable row level security;
alter table public.rs_pedidos enable row level security;

drop policy if exists rs_admin_prof on public.rs_profesionales;
create policy rs_admin_prof on public.rs_profesionales for all to authenticated using (rs_es_admin()) with check (rs_es_admin());
drop policy if exists rs_admin_ped on public.rs_pedidos;
create policy rs_admin_ped on public.rs_pedidos for all to authenticated using (rs_es_admin()) with check (rs_es_admin());

-- Lo único que puede hacer el público: ver el directorio autorizado y dejar un pedido.
-- Comentarios reales de Google (autor y texto), hasta 3 por profesional.
alter table public.rs_profesionales add column if not exists google_comentarios jsonb not null default '[]';

drop function if exists public.rs_directorio();
create function public.rs_directorio()
returns table (id bigint, nombre text, rubro text, zona text, disponibilidad text, matricula_verificada boolean, foto_url text,
  google_url text, google_puntaje numeric, google_resenas int, google_comentarios jsonb, trabajos bigint, puntaje numeric, cumplimiento numeric)
language sql stable security definer set search_path = public as $$
  select p.id, p.nombre, p.rubro, p.zona, p.disponibilidad, p.matricula_verificada, p.foto_url, p.google_url, p.google_puntaje, p.google_resenas, p.google_comentarios,
    count(t.id),
    round(avg((t.p_calidad + t.p_trato + t.p_limpieza + t.p_precio) / 4.0), 1),
    round(100 * avg((t.llego_horario::int + t.presupuesto_a_tiempo::int + t.termino_en_fecha::int) / 3.0))
  from rs_profesionales p
  left join rs_pedidos t on t.profesional_id = p.id and t.estado = 'Cerrado'
  where p.publicado and p.autoriza_publicar
  group by p.id
  order by p.nombre
$$;

drop function if exists public.rs_pedir_turno(text,text,text,text,text,bigint);
create function public.rs_pedir_turno(nombre text, telefono text, direccion text, problema text, cuando text, profesional bigint default null, urgencia text default 'Normal')
returns void language plpgsql security definer set search_path = public as $$
begin
  if length(trim(coalesce(nombre,''))) = 0 or length(trim(coalesce(problema,''))) = 0 then raise exception 'Faltan datos'; end if;
  if (select count(*) from rs_pedidos where creado > now() - interval '1 hour') >= 30 then raise exception 'Demasiados pedidos'; end if;
  insert into rs_pedidos (cliente_nombre, cliente_telefono, direccion, problema, cuando, profesional_id, urgencia)
  values (left(nombre,100), left(telefono,40), left(direccion,200), left(problema,1000), left(cuando,100),
    (select p.id from rs_profesionales p where p.id = profesional and p.publicado and p.autoriza_publicar),
    case when urgencia = 'Alta' then 'Alta' else 'Normal' end);
end $$;

revoke all on function public.rs_directorio(), public.rs_pedir_turno(text,text,text,text,text,bigint,text), public.rs_es_admin() from public;
grant execute on function public.rs_directorio(), public.rs_pedir_turno(text,text,text,text,text,bigint,text) to anon, authenticated;
grant execute on function public.rs_es_admin() to authenticated;
grant select, insert, update, delete on public.rs_profesionales, public.rs_pedidos to authenticated;
revoke all on public.rs_profesionales, public.rs_pedidos, public.rs_admins from anon;

-- Último paso, después de crear tu usuario en Authentication > Users:
-- insert into public.rs_admins select id from auth.users where email = 'TU_EMAIL';
