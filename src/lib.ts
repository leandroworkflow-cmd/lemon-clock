import { createClient } from '@supabase/supabase-js'

export type Product = {
  id: string; brand: string; model: string; price_cents: number; stock: number; dial: string; hand: string
  ref?: string | null; case_mm?: number | null; movement?: string | null; condition?: string | null; image_url?: string | null
  images?: string[] | null
}

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const supabase = url && key ? createClient(url, key) : null
export const WHATSAPP = import.meta.env.VITE_WHATSAPP as string | undefined

// Galeria: a primeira foto é a capa. Cai para image_url se a peça ainda não tem galeria.
export const gallery = (p: Product): string[] => (p.images?.length ? p.images : p.image_url ? [p.image_url] : [])

export const brl = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

// Vitrine de demonstração: aparece enquanto o Supabase não estiver configurado
export const DEMO: Product[] = [
  ['Rolex', 'Submariner Date', 8990000, 3, '#10261f', '#d9cb7b', 41, 'Automático'],
  ['Audemars Piguet', 'Royal Oak 15500', 24500000, 1, '#1d2b45', '#d9cb7b', 41, 'Automático'],
  ['Omega', 'Speedmaster Moonwatch', 3890000, 5, '#121212', '#d9cb7b', 42, 'Manual'],
  ['Hublot', 'Big Bang Unico', 11900000, 2, '#1c1b17', '#d9cb7b', 42, 'Automático'],
  ['Cartier', 'Tank Must', 2450000, 4, '#ece6d2', '#8a1c1c', null, 'Quartzo'],
  ['Tissot', 'PRX Powermatic 80', 480000, 12, '#2a4a5e', '#d9cb7b', 40, 'Automático'],
  ['Breitling', 'Navitimer B01', 5690000, 0, '#171717', '#d9cb7b', 43, 'Automático'],
  ['Casio G-Shock', 'GA-2100 CasiOak', 89900, 25, '#2a2a26', '#d9cb7b', 45, 'Quartzo']
].map(([brand, model, price_cents, stock, dial, hand, case_mm, movement], i) => ({
  id: `demo-${i}`, brand, model, price_cents, stock, dial, hand, case_mm, movement, condition: 'Novo'
})) as Product[]

export type Cliente = { nome: string; email: string; telefone: string; cep: string; rua: string; numero: string; complemento: string; bairro: string; cidade: string; uf: string }
export const CLIENTE_VAZIO: Cliente = { nome: '', email: '', telefone: '', cep: '', rua: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '' }
export const UFS = ['AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT','PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO']
const KEY = 'pellegrini:cliente'
export const loadCliente = (): Cliente => { try { return { ...CLIENTE_VAZIO, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return CLIENTE_VAZIO } }
export const saveCliente = (c: Cliente) => { try { localStorage.setItem(KEY, JSON.stringify(c)) } catch { /* sem storage */ } }
