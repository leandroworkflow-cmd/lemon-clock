import { useEffect, useMemo, useState } from 'react'
import { DEMO, Product, brl, supabase } from './lib'

function Dial({ dial, hand, size = 200, live = false }: { dial: string; hand: string; size?: number; live?: boolean }) {
  const [t, setT] = useState(() => (live ? new Date() : new Date(2000, 0, 1, 10, 10, 30)))
  useEffect(() => {
    if (!live) return
    const i = setInterval(() => setT(new Date()), 1000)
    return () => clearInterval(i)
  }, [live])
  const s = t.getSeconds(), m = t.getMinutes() + s / 60, h = (t.getHours() % 12) + m / 60
  const light = dial.startsWith('#e') || dial.startsWith('#f')
  const ink = light ? '#1a1a1a' : '#ece9de'
  return (
    <svg viewBox="-100 -100 200 200" width={size} height={size} role="img" aria-label="Mostrador de relógio">
      <circle r="97" fill="#a9a79c" /><circle r="93" fill="#2b2a26" /><circle r="88" fill={dial} />
      {Array.from({ length: 60 }, (_, i) => (
        <line key={i} y1={i % 5 ? -82 : -76} y2={-86} transform={`rotate(${i * 6})`} stroke={ink} strokeWidth={i % 5 ? 0.8 : 2.4} />
      ))}
      <line y2="-48" transform={`rotate(${h * 30})`} stroke={ink} strokeWidth="5" strokeLinecap="round" />
      <line y2="-70" transform={`rotate(${m * 6})`} stroke={ink} strokeWidth="3" strokeLinecap="round" />
      {live && <line y1="14" y2="-74" transform={`rotate(${s * 6})`} stroke={hand} strokeWidth="1.4" />}
      <circle r="4" fill={hand} />
    </svg>
  )
}

type Line = { p: Product; qty: number }

export default function App() {
  const [products, setProducts] = useState<Product[]>(DEMO)
  const [brand, setBrand] = useState('Todas')
  const [cart, setCart] = useState<Line[]>([])
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    supabase?.from('products').select('*').order('brand').then(({ data }) => data?.length && setProducts(data as Product[]))
  }, [])

  const brands = useMemo(() => ['Todas', ...new Set(products.map(p => p.brand))], [products])
  const shown = products.filter(p => brand === 'Todas' || p.brand === brand)
  const total = cart.reduce((s, l) => s + l.p.price_cents * l.qty, 0)

  const add = (p: Product) => {
    setCart(c => {
      const l = c.find(x => x.p.id === p.id)
      if (l) return c.map(x => (x.p.id === p.id ? { ...x, qty: Math.min(x.qty + 1, p.stock) } : x))
      return [...c, { p, qty: 1 }]
    })
    setOpen(true)
  }
  const remove = (id: string) => setCart(c => c.filter(l => l.p.id !== id))

  const pay = async () => {
    setBusy(true); setErr('')
    try {
      const r = await fetch('/api/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: cart.map(l => ({ id: l.p.id, qty: l.qty })) })
      })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error)
      location.href = j.url
    } catch (e: any) { setErr(e.message || 'Não foi possível iniciar o pagamento.') }
    setBusy(false)
  }

  return (
    <>
      <header className="top">
        <a className="logo" href="/">Lemon<span>'</span>clock</a>
        <button className="bag" onClick={() => setOpen(true)}>Sacola ({cart.reduce((s, l) => s + l.qty, 0)})</button>
      </header>

      <section className="hero">
        <div>
          <h1>O tempo certo<br />merece um relógio<br />à altura.</h1>
          <p>Alta relojoaria selecionada, com procedência. Pague no Pix ou parcele em até 12x no cartão.</p>
          <a className="cta" href="#colecao">Ver coleção</a>
        </div>
        <div className="live"><Dial dial="#14130f" hand="#f2e94e" size={340} live /></div>
      </section>

      <main id="colecao" className="wrap">
        <div className="chips" role="tablist" aria-label="Marcas">
          {brands.map(b => (
            <button key={b} className={b === brand ? 'on' : ''} onClick={() => setBrand(b)}>{b}</button>
          ))}
        </div>
        <div className="grid">
          {shown.map(p => (
            <article key={p.id} className="card">
              <div className="face"><Dial dial={p.dial} hand={p.hand} size={170} /></div>
              <h3>{p.brand}</h3>
              <p className="model">{p.model}</p>
              <p className="price">{brl(p.price_cents)}</p>
              <p className="pix">{brl(Math.round(p.price_cents * 0.95))} no Pix</p>
              <p className={`stock ${p.stock === 0 ? 'out' : p.stock <= 2 ? 'low' : ''}`}>
                {p.stock === 0 ? 'Esgotado' : p.stock <= 2 ? `Últimas ${p.stock} unidade${p.stock > 1 ? 's' : ''}` : 'Pronta entrega'}
              </p>
              <button disabled={p.stock === 0} onClick={() => add(p)}>{p.stock === 0 ? 'Indisponível' : 'Adicionar à sacola'}</button>
            </article>
          ))}
        </div>
      </main>

      <footer>Lemon'clock · Pagamento seguro via Mercado Pago · Pix, débito e crédito</footer>

      {open && <div className="veil" onClick={() => setOpen(false)} />}
      <aside className={`drawer ${open ? 'open' : ''}`} aria-hidden={!open}>
        <div className="dh"><h2>Sua sacola</h2><button onClick={() => setOpen(false)}>Fechar</button></div>
        {!cart.length && <p className="empty">Sua sacola está vazia. Escolha um relógio na coleção.</p>}
        {cart.map(l => (
          <div key={l.p.id} className="line">
            <div><strong>{l.p.brand}</strong><br />{l.p.model}<br /><small>{l.qty} × {brl(l.p.price_cents)}</small></div>
            <button onClick={() => remove(l.p.id)}>Remover</button>
          </div>
        ))}
        {!!cart.length && (
          <div className="pay">
            <p className="tot">Total <strong>{brl(total)}</strong></p>
            {err && <p className="err" role="alert">{err}</p>}
            <button className="cta" disabled={busy} onClick={pay}>{busy ? 'Abrindo pagamento…' : 'Pagar com Pix ou cartão'}</button>
          </div>
        )}
      </aside>
    </>
  )
}
