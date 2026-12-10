import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient } from '@supabase/supabase-js'

// Preço e estoque são sempre conferidos AQUI (servidor), nunca confiamos no que vem do navegador.
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).end()
  const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  try {
    const items: { id: string; qty: number }[] = req.body?.items ?? []
    if (!items.length) throw new Error('Carrinho vazio')
    const { data: prods } = await db.from('products').select('*').in('id', items.map(i => i.id))
    const lines = items.map(i => {
      const p = prods?.find(x => x.id === i.id)
      if (!p || i.qty < 1 || p.stock < i.qty) throw new Error(`Sem estoque: ${p?.model ?? i.id}`)
      return { id: p.id, qty: i.qty, title: `${p.brand} ${p.model}`, price_cents: p.price_cents }
    })
    const total = lines.reduce((s, l) => s + l.price_cents * l.qty, 0)
    const { data: order, error } = await db.from('orders').insert({ items: lines, total_cents: total }).select().single()
    if (error) throw error

    const site = process.env.SITE_URL!
    const mp = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: lines.map(l => ({ title: l.title, quantity: l.qty, unit_price: l.price_cents / 100, currency_id: 'BRL' })),
        external_reference: order.id,
        notification_url: `${site}/api/webhook`,
        back_urls: { success: `${site}/?pago=1`, pending: `${site}/?pendente=1`, failure: `${site}/?erro=1` },
        auto_return: 'approved',
        payment_methods: { installments: 12 } // Pix, débito e crédito vêm habilitados no Checkout Pro
      })
    }).then(r => r.json())
    if (!mp.init_point) throw new Error('Erro ao criar pagamento')
    res.status(200).json({ url: mp.init_point })
  } catch (e: any) {
    res.status(409).json({ error: e.message ?? 'Erro' })
  }
}
