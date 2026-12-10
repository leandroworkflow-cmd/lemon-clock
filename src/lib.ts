import { createClient } from '@supabase/supabase-js'

export type Product = { id: string; brand: string; model: string; price_cents: number; stock: number; dial: string; hand: string }

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const supabase = url && key ? createClient(url, key) : null

export const brl = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

// Vitrine de demonstração: aparece enquanto o Supabase não estiver configurado
export const DEMO: Product[] = [
  ['Rolex', 'Submariner Date', 8990000, 3, '#0f2a24', '#f2e94e'],
  ['Audemars Piguet', 'Royal Oak 15500', 24500000, 1, '#1d2b45', '#e8e6dc'],
  ['Omega', 'Speedmaster Moonwatch', 3890000, 5, '#141414', '#e8e6dc'],
  ['Hublot', 'Big Bang Unico', 11900000, 2, '#222018', '#f2e94e'],
  ['Cartier', 'Tank Must', 2450000, 4, '#efe9d6', '#1a1a1a'],
  ['Tissot', 'PRX Powermatic 80', 480000, 12, '#2a4a5e', '#e8e6dc'],
  ['Breitling', 'Navitimer B01', 5690000, 0, '#1a1a1a', '#f2e94e'],
  ['Casio G-Shock', 'GA-2100 CasiOak', 89900, 25, '#2b2b27', '#f2e94e']
].map(([brand, model, price_cents, stock, dial, hand], i) => ({
  id: `demo-${i}`, brand, model, price_cents, stock, dial, hand
})) as Product[]
