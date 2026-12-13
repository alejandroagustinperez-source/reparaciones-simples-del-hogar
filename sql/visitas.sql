-- Visitas a las notas del blog: país, provincia y ciudad. No se guarda la IP ni ningún dato de la persona.
create table if not exists public.rs_visitas (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  slug text not null,
  pais text not null default '',
  region text not null default '',
  ciudad text not null default ''
);
create index if not exists rs_visitas_creado on public.rs_visitas (creado);
alter table public.rs_visitas enable row level security;
drop policy if exists rs_admin on public.rs_visitas;
create policy rs_admin on public.rs_visitas for select to authenticated using (public.rs_es_admin());
revoke all on public.rs_visitas from anon;
grant select on public.rs_visitas to authenticated;

create or replace function public.rs_registrar_visita(p_slug text, p_pais text, p_region text, p_ciudad text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_slug !~ '^[a-z0-9-]{1,120}$' then return; end if;
  -- Freno contra cargas automáticas.
  if (select count(*) from rs_visitas where creado > now() - interval '1 minute') >= 120 then return; end if;
  insert into rs_visitas (slug, pais, region, ciudad)
  values (p_slug, left(coalesce(p_pais,''),2), left(coalesce(p_region,''),3), left(coalesce(p_ciudad,''),80));
end $$;

-- Resumen para el tablero. Corre con los permisos de quien la llama: solo el administrador ve filas.
create or replace function public.rs_resumen_visitas(p_dias int)
returns jsonb language sql stable set search_path = public as $$
  with v as (select * from rs_visitas where creado > now() - make_interval(days => p_dias))
  select jsonb_build_object(
    'total', (select count(*) from v),
    'notas', (select coalesce(jsonb_agg(t), '[]') from (select slug as clave, count(*) as n from v group by slug order by n desc, slug limit 15) t),
    'paises', (select coalesce(jsonb_agg(t), '[]') from (select pais as clave, count(*) as n from v group by pais order by n desc limit 12) t),
    'provincias', (select coalesce(jsonb_agg(t), '[]') from (select region as clave, count(*) as n from v where pais = 'AR' and region <> '' group by region order by n desc limit 24) t),
    'ciudades', (select coalesce(jsonb_agg(t), '[]') from (select ciudad, region, count(*) as n from v where pais = 'AR' and ciudad <> '' group by ciudad, region order by n desc limit 15) t)
  )
$$;

revoke all on function public.rs_registrar_visita(text,text,text,text), public.rs_resumen_visitas(int) from public;
grant execute on function public.rs_registrar_visita(text,text,text,text) to anon, authenticated;
grant execute on function public.rs_resumen_visitas(int) to authenticated;
