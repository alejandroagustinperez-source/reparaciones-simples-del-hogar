-- Próximo paso con cada profesional, para la pestaña "Agenda" del tablero.
alter table public.rs_profesionales
  add column if not exists agenda_fecha date,
  add column if not exists agenda_hora time,
  add column if not exists agenda_tipo text,
  add column if not exists agenda_nota text;

alter table public.rs_profesionales add column if not exists agenda_lugar text;
