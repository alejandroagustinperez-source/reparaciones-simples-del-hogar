import { createClient } from '@supabase/supabase-js'

// Proyecto "quipu" de Supabase (ver CONTEXTO.md). Son valores públicos; la seguridad la dan las reglas RLS.
// Van fijos acá porque en Vercel quedó una variable NEXT_PUBLIC_SUPABASE_ANON_KEY vieja que pisa a .env.local.
export const supabase = createClient(
  'https://bgjwxlfopuaebuqciaes.supabase.co',
  'sb_publishable_NsEDXG1sWXYl5MmuhM0ZIQ_ySf6loIm'
)
