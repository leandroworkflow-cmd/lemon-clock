import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient } from '@supabase/supabase-js'

// O Mercado Pago avisa aqui. Confirmamos consultando o pagamento direto na API deles (não dá pra forjar).
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const id = (req.query['data.id'] as string) ?? req.body?.data?.id
  if (!id) return res.status(200).end()
  const pay = await fetch(`https://api.mercadopago.com/v1/payments/${id}`, {
    headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}` }
  }).then(r => r.json())
  if (pay.status === 'approved' && pay.external_reference) {
    const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
    await db.rpc('confirm_order', { p_order: pay.external_reference })
    await db.from('orders').update({ payment_id: String(pay.id), payment_method: pay.payment_type_id ?? null }).eq('id', pay.external_reference)
  }
  res.status(200).end()
}
