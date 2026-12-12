import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient } from '@supabase/supabase-js'

// ===== FRETE: valores iniciais, ajuste ao que a loja realmente cobra =====
const GRATIS_ACIMA_CENTS = 500000 // frete grátis a partir de R$ 5.000,00
const TAXA_REGIAO: Record<string, number> = { SE: 4500, S: 6500, CO: 7500, NE: 8500, N: 11000 } // em centavos
const REGIAO: Record<string, string> = {
  SP: 'SE', RJ: 'SE', MG: 'SE', ES: 'SE', PR: 'S', SC: 'S', RS: 'S', DF: 'CO', GO: 'CO', MT: 'CO', MS: 'CO',
  BA: 'NE', SE: 'NE', AL: 'NE', PE: 'NE', PB: 'NE', RN: 'NE', CE: 'NE', PI: 'NE', MA: 'NE',
  PA: 'N', AM: 'N', AC: 'N', RO: 'N', RR: 'N', AP: 'N', TO: 'N'
}
const calcFrete = (uf: string, subtotal: number) => {
  const reg = REGIAO[uf]
  if (!reg) throw new Error('Selecione o estado de entrega')
  return subtotal >= GRATIS_ACIMA_CENTS ? 0 : TAXA_REGIAO[reg]
}
const txt = (v: unknown, max = 120) => String(v ?? '').trim().slice(0, max)
const digits = (v: unknown) => String(v ?? '').replace(/\D/g, '')

// Preço, estoque e frete são sempre calculados AQUI (servidor), nunca confiamos no navegador.
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).end()
  const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  try {
    const body = req.body ?? {}
    const items: { id: string; qty: number }[] = (Array.isArray(body.items) ? body.items : []).map((i: any) => ({ id: String(i.id), qty: Math.floor(Number(i.qty)) }))
    if (!items.length) throw new Error('Carrinho vazio')
    const { data: prods } = await db.from('products').select('*').in('id', items.map(i => i.id))
    const lines = items.map(i => {
      const p = prods?.find(x => x.id === i.id)
      if (!p || !(i.qty >= 1) || p.stock < i.qty) throw new Error(`Sem estoque: ${p?.model ?? i.id}`)
      return { id: p.id as string, qty: i.qty, title: `${p.brand} ${p.model}`, price_cents: p.price_cents as number }
    })
    const subtotal = lines.reduce((s, l) => s + l.price_cents * l.qty, 0)

    if (body.action === 'quote') {
      const f = calcFrete(txt(body.uf, 2).toUpperCase(), subtotal)
      return res.status(200).json({ subtotal_cents: subtotal, frete_cents: f, total_cents: subtotal + f })
    }

    const c = { nome: txt(body.customer?.nome), email: txt(body.customer?.email), telefone: digits(body.customer?.telefone).slice(0, 13) }
    const a = {
      cep: digits(body.address?.cep).slice(0, 8), rua: txt(body.address?.rua), numero: txt(body.address?.numero, 20),
      complemento: txt(body.address?.complemento, 60), bairro: txt(body.address?.bairro, 80),
      cidade: txt(body.address?.cidade, 80), uf: txt(body.address?.uf, 2).toUpperCase()
    }
    if (c.nome.length < 3) throw new Error('Informe seu nome completo')
    if (!/^\S+@\S+\.\S+$/.test(c.email)) throw new Error('E-mail inválido')
    if (c.telefone.length < 10) throw new Error('Informe o WhatsApp com DDD')
    if (a.cep.length !== 8 || !a.rua || !a.numero || !a.bairro || !a.cidade) throw new Error('Preencha o endereço completo')
    const frete = calcFrete(a.uf, subtotal)

    const { data: order, error } = await db.from('orders')
      .insert({ items: lines, total_cents: subtotal + frete, shipping_cents: frete, customer: c, address: a }).select().single()
    if (error) throw error

    const site = process.env.SITE_URL!
    const mpItems = lines.map(l => ({ title: l.title, quantity: l.qty, unit_price: l.price_cents / 100, currency_id: 'BRL' }))
    if (frete > 0) mpItems.push({ title: 'Frete', quantity: 1, unit_price: frete / 100, currency_id: 'BRL' })
    const mp = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: mpItems,
        payer: { name: c.nome, email: c.email },
        external_reference: order.id,
        statement_descriptor: 'PELLEGRINI',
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
