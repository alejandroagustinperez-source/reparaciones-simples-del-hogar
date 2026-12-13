import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// .env.local trae valores de relleno ("tu-proyecto"): sin una base real no se crea el cliente.
export const supabase = url && key && !url.includes('tu-proyecto') ? createClient(url, key) : null
