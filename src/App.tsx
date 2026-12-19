import { FormEvent, useEffect, useId, useMemo, useState } from 'react'
import { Cliente, DEMO, Product, UFS, WHATSAPP, brl, gallery, loadCliente, saveCliente, supabase } from './lib'

function useNow(live: boolean) {
  const [t, setT] = useState(() => Date.now())
  useEffect(() => {
    if (!live) return
    let id = 0
    const f = () => { setT(Date.now()); id = requestAnimationFrame(f) }
    id = requestAnimationFrame(f)
    return () => cancelAnimationFrame(id)
  }, [live])
  return t
}

function Dial({ dial, hand, size = 200, live = false }: { dial: string; hand: string; size?: number; live?: boolean }) {
  const now = useNow(live)
  const id = useId().replace(/:/g, '')
  const d = live ? new Date(now) : new Date(2000, 0, 1, 10, 8, 36)
  const s = d.getSeconds() + (live ? d.getMilliseconds() / 1000 : 0)
  const m = d.getMinutes() + s / 60
  const h = (d.getHours() % 12) + m / 60
  const light = parseInt(dial.slice(1, 3), 16) > 200
  const ink = light ? '#1a1a17' : '#e9e5d6'
  const metal = `url(#m${id})`
  return (
    <svg viewBox="-100 -100 200 200" width={size} height={size} role="img" aria-label="Mostrador de relógio">
      <defs>
        <linearGradient id={`m${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6f4ec" /><stop offset=".45" stopColor="#8d8b81" /><stop offset=".7" stopColor="#d8d5c8" /><stop offset="1" stopColor="#6f6d64" />
        </linearGradient>
        <radialGradient id={`v${id}`} cx=".32" cy=".28" r=".95">
          <stop offset="0" stopColor="#fff" stopOpacity=".18" /><stop offset=".55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".5" />
        </radialGradient>
      </defs>
      <circle r="99" fill={metal} /><circle r="94" fill="#080807" /><circle r="90" fill={dial} />
      {Array.from({ length: 72 }, (_, i) => (
        <line key={i} y2="-90" transform={`rotate(${i * 5})`} stroke="#fff" strokeOpacity={i % 2 ? 0.02 : 0.06} strokeWidth="1.8" />
      ))}
      <circle r="90" fill={`url(#v${id})`} />
      {Array.from({ length: 60 }, (_, i) => i % 5 !== 0 && (
        <line key={i} y1="-86" y2="-89" transform={`rotate(${i * 6})`} stroke={ink} strokeOpacity=".55" strokeWidth=".7" />
      ))}
      {Array.from({ length: 12 }, (_, i) => {
        const big = i % 3 === 0, w = big ? 4.8 : 3.2
        return <rect key={i} x={-w / 2} y={-83} width={w} height={big ? 15 : 10} rx=".9" fill={metal} stroke="#050504" strokeWidth=".4" transform={`rotate(${i * 30})`} />
      })}
      <text y="-36" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontStyle="italic" fontSize="9.5" fill={ink}>Pellegrini</text>
      <text y="44" textAnchor="middle" fontFamily="Jost, sans-serif" fontSize="3.6" letterSpacing="1.6" fill={ink} fillOpacity=".7">AUTOMATIC</text>
      <g transform={`rotate(${h * 30})`}><path d="M-3.6 9 L-2.5 -44 L0 -53 L2.5 -44 L3.6 9Z" fill={metal} stroke="#050504" strokeWidth=".5" /></g>
      <g transform={`rotate(${m * 6})`}><path d="M-2.7 9 L-1.8 -68 L0 -78 L1.8 -68 L2.7 9Z" fill={metal} stroke="#050504" strokeWidth=".5" /></g>
      <g transform={`rotate(${s * 6})`}><line y1="20" y2="-80" stroke={hand} strokeWidth="1" /><circle cy="14" r="2.6" fill={hand} /></g>
      <circle r="4.6" fill={metal} /><circle r="1.5" fill={dial} />
      <path d="M-72 -46 A86 86 0 0 1 14 -84 Q-34 -62 -72 -46Z" fill="#fff" fillOpacity=".07" />
    </svg>
  )
}

const Photo = ({ p, size, i = 0 }: { p: Product; size: number; i?: number }) => {
  const g = gallery(p)
  return g[i] ? <img src={g[i]} alt={`${p.brand} ${p.model}, foto ${i + 1}`} loading="lazy" /> : <Dial dial={p.dial} hand={p.hand} size={size} />
}

const stockLabel = (n: number) => (n === 0 ? 'Esgotado' : n <= 2 ? `Restam ${n}` : 'Disponível')

const Svg = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
const IMenu = () => <Svg><path d="M5 9h22M5 16h22M5 23h22" /></Svg>
const ISearch = () => <Svg><circle cx="14" cy="14" r="8" /><path d="m20 20 7 7" /></Svg>
const IBag = () => <Svg><path d="M7 11h18l-1.5 16h-15z" /><path d="M12 11V9a4 4 0 0 1 8 0v2" /></Svg>
const IShield = () => <Svg><path d="M16 3 6 7v8c0 7 4 11 10 14 6-3 10-7 10-14V7z" /><path d="m11.5 16 3.5 3.5 6-7" /></Svg>
const IDiamond = () => <Svg><path d="M9 6h14l5 7-12 14L4 13z" /><path d="M4 13h24M12 6l-3 7 7 14 7-14-3-7" /></Svg>
const ITruck = () => <Svg><path d="M3 9h17v14H3zM20 14h6l3 4v5h-9" /><circle cx="9" cy="24" r="2.5" /><circle cx="24" cy="24" r="2.5" /></Svg>

type Line = { p: Product; qty: number }

export default function App() {
  const [products, setProducts] = useState<Product[]>(DEMO)
  const [brand, setBrand] = useState('Todas')
  const [sort, setSort] = useState('padrao')
  const [cart, setCart] = useState<Line[]>([])
  const [open, setOpen] = useState(false)
  const [sel, setSel] = useState<Product | null>(null)
  const [ph, setPh] = useState(0)
  const [menu, setMenu] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [step, setStep] = useState<'sacola' | 'dados'>('sacola')
  const [cli, setCli] = useState<Cliente>(loadCliente)
  const [quote, setQuote] = useState<{ subtotal_cents: number; frete_cents: number; total_cents: number } | null>(null)
  const ret = useMemo(() => {
    const q = new URLSearchParams(location.search)
    return q.has('pago') ? 'pago' : q.has('pendente') ? 'pendente' : q.has('erro') ? 'erro' : ''
  }, [])
  const [showRet, setShowRet] = useState(!!ret)
  useEffect(() => { if (ret) history.replaceState(null, '', '/') }, [ret])
  useEffect(() => { if (!cart.length) setStep('sacola') }, [cart.length])

  useEffect(() => {
    supabase?.from('products').select('*').order('brand').then(({ data }) => data?.length && setProducts(data as Product[]))
  }, [])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setSel(null); setOpen(false); setMenu(false); setSearchOpen(false) } }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [])

  const brands = useMemo(() => ['Todas', ...new Set(products.map(p => p.brand))], [products])
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase()
    const l = products.filter(p => (brand === 'Todas' || p.brand === brand) && (!t || `${p.brand} ${p.model}`.toLowerCase().includes(t)))
    if (sort === 'menor') l.sort((a, b) => a.price_cents - b.price_cents)
    if (sort === 'maior') l.sort((a, b) => b.price_cents - a.price_cents)
    return l
  }, [products, brand, sort, q])
  const total = cart.reduce((s, l) => s + l.p.price_cents * l.qty, 0)
  const count = cart.reduce((s, l) => s + l.qty, 0)

  useEffect(() => {
    setQuote(null)
    if (step !== 'dados' || !cli.uf || !cart.length) return
    let alive = true
    const t = setTimeout(async () => {
      try {
        const r = await fetch('/api/checkout', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'quote', uf: cli.uf, items: cart.map(l => ({ id: l.p.id, qty: l.qty })) })
        })
        const j = await r.json()
        if (!alive) return
        if (r.ok) { setQuote(j); setErr('') } else setErr(j.error || '')
      } catch { /* sem rede */ }
    }, 250)
    return () => { alive = false; clearTimeout(t) }
  }, [step, cli.uf, cart])

  const set = (k: keyof Cliente) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { const v = e.target.value; setCli(c => ({ ...c, [k]: v })) }
  const onCep = async (v: string) => {
    const d = v.replace(/\D/g, '').slice(0, 8)
    setCli(c => ({ ...c, cep: d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d }))
    if (d.length !== 8) return
    try {
      const j = await fetch(`https://viacep.com.br/ws/${d}/json/`).then(r => r.json())
      if (!j.erro) setCli(c => ({ ...c, rua: j.logradouro || c.rua, bairro: j.bairro || c.bairro, cidade: j.localidade || c.cidade, uf: j.uf || c.uf }))
    } catch { /* preenche à mão */ }
  }

  const add = (p: Product) => {
    setCart(c => c.some(x => x.p.id === p.id)
      ? c.map(x => (x.p.id === p.id ? { ...x, qty: Math.min(x.qty + 1, p.stock) } : x))
      : [...c, { p, qty: 1 }])
    setSel(null); setOpen(true)
  }

  const pay = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(''); saveCliente(cli)
    try {
      const r = await fetch('/api/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'pay', items: cart.map(l => ({ id: l.p.id, qty: l.qty })),
          customer: { nome: cli.nome, email: cli.email, telefone: cli.telefone },
          address: { cep: cli.cep, rua: cli.rua, numero: cli.numero, complemento: cli.complemento, bairro: cli.bairro, cidade: cli.cidade, uf: cli.uf }
        })
      })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error)
      location.href = j.url
    } catch (e: any) { setErr(e.message || 'Não foi possível iniciar o pagamento.') }
    setBusy(false)
  }

  const wa = WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Olá! Vim pelo site da Pellegrini.")}` : ''

  return (
    <>
      <header className="nav">
        <button className="ib" onClick={() => setMenu(true)} aria-label="Abrir menu"><IMenu /></button>
        <a className="brandmark" href="/" aria-label="Pellegrini, página inicial">
          <img src="/monograma-claro.png" alt="" /><span>Pellegrini</span>
        </a>
        <div className="tools">
          <button className="ib" onClick={() => setSearchOpen(v => !v)} aria-label="Buscar relógios" aria-expanded={searchOpen}><ISearch /></button>
          <button className="ib" onClick={() => setOpen(true)} aria-label={`Sacola${count ? `, ${count} item(ns)` : ''}`}>
            <IBag />{count > 0 && <span className="cnt">{count}</span>}
          </button>
        </div>
        {searchOpen && (
          <form className="sbar" role="search" onSubmit={e => { e.preventDefault(); document.getElementById('colecao')?.scrollIntoView({ behavior: 'smooth' }) }}>
            <input autoFocus type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar por marca ou modelo" aria-label="Buscar por marca ou modelo" />
          </form>
        )}
      </header>

      {showRet && (
        <div className={`notice ${ret}`} role="status">
          <span>{ret === 'pago' ? 'Pagamento recebido. Obrigado! Vamos confirmar o seu pedido e entrar em contato pelo WhatsApp.'
            : ret === 'pendente' ? 'Seu pagamento está pendente. Assim que o Pix ou o cartão for confirmado, avisamos você.'
            : 'O pagamento não foi concluído. Você pode tentar de novo quando quiser.'}</span>
          <button onClick={() => setShowRet(false)} aria-label="Fechar aviso">Fechar</button>
        </div>
      )}

      <section className="hero">
        <img className="hero-img" src="/hero.webp" alt="Relógios sobre pedestais de mármore preto com detalhes dourados" />
        <div className="hero-copy">
          <img className="big-mono" src="/monograma-claro.png" alt="" />
          <h1 className="big-name">Pellegrini</h1>
          <p className="slogan">Tempo é estilo.<br />Estilo é Pellegrini.</p>
          <span className="rule" />
          <p className="sub">Relógios de alta relojoaria, design atemporal e precisão absoluta.</p>
          <a className="btn-outline" href="#colecao">Explorar coleção <span aria-hidden="true">→</span></a>
        </div>
      </section>

      <div className="tbar">
        <div><IShield />Compra segura</div>
        <div><IDiamond />Produtos originais</div>
        <div><ITruck />Entrega em todo o Brasil</div>
      </div>

      <section className="houses" aria-label="Marcas">
        {brands.filter(b => b !== 'Todas').map(b => (
          <button key={b} onClick={() => { setBrand(b); document.getElementById('colecao')?.scrollIntoView({ behavior: 'smooth' }) }}>{b}</button>
        ))}
      </section>

      <main id="colecao" className="wrap">
        <div className="bar">
          <div className="tabs">
            {brands.map(b => <button key={b} className={b === brand ? 'on' : ''} onClick={() => setBrand(b)}>{b}</button>)}
          </div>
          <label className="sort">Ordenar
            <select value={sort} onChange={e => setSort(e.target.value)}>
              <option value="padrao">Seleção da casa</option><option value="menor">Menor preço</option><option value="maior">Maior preço</option>
            </select>
          </label>
        </div>
        <div className="grid">
          {shown.map(p => (
            <article key={p.id} className="piece">
              <button className="plinth" onClick={() => { setSel(p); setPh(0) }} aria-label={`Ver ${p.brand} ${p.model}`}>
                <span className={`tag ${p.stock === 0 ? 'out' : p.stock <= 2 ? 'low' : ''}`}>{stockLabel(p.stock)}</span>
                <Photo p={p} size={230} />
                {gallery(p)[1] && <img className="alt" src={gallery(p)[1]} alt="" loading="lazy" />}
              </button>
              <p className="brand">{p.brand}</p>
              <h3>{p.model}</h3>
              <p className="price">{brl(p.price_cents)}</p>
            </article>
          ))}
        </div>
      </main>

      <section className="trust">
        <div><h4>Pagamento protegido</h4><p>Pix, débito e crédito em até 12x, processados pelo Mercado Pago.</p></div>
        <div><h4>Cada peça, por inteiro</h4><p>Modelo, caixa, mecanismo e estado informados antes de você decidir.</p></div>
        <div><h4>Atendimento pessoal</h4><p>Dúvidas sobre uma peça? Fale com a gente antes de comprar.</p></div>
      </section>

      <section id="atendimento" className="concierge">
        <h2>Prefere conversar antes de decidir?</h2>
        {wa ? <a className="cta" href={wa} target="_blank" rel="noreferrer">Falar no WhatsApp</a> : <p className="muted">Em breve: atendimento por WhatsApp.</p>}
      </section>

      <footer><img className="flogo" src="/logo-pellegrini.png" alt="Pellegrini" /><span>Pagamento seguro via Mercado Pago · Pix, débito e crédito</span></footer>

      {(open || sel || menu) && <div className="veil" onClick={() => { setOpen(false); setSel(null); setMenu(false) }} />}

      {sel && (
        <div className="detail" role="dialog" aria-modal="true" aria-label={`${sel.brand} ${sel.model}`}>
          <button className="x" onClick={() => setSel(null)}>Fechar</button>
          <div className="dleft">
            <div className="dview"><Photo p={sel} size={380} i={ph} /></div>
            {gallery(sel).length > 1 && (
              <div className="thumbs">
                {gallery(sel).map((u, i) => (
                  <button key={u} className={i === ph ? 'on' : ''} onClick={() => setPh(i)} aria-label={`Ver foto ${i + 1}`}><img src={u} alt="" /></button>
                ))}
              </div>
            )}
          </div>
          <div className="dinfo">
            <p className="brand">{sel.brand}</p>
            <h2>{sel.model}</h2>
            <p className="price big">{brl(sel.price_cents)}</p>
            <p className="muted">ou até 12x no cartão · ou à vista no Pix</p>
            <dl>
              {sel.ref && <><dt>Referência</dt><dd>{sel.ref}</dd></>}
              {sel.case_mm && <><dt>Caixa</dt><dd>{sel.case_mm} mm</dd></>}
              {sel.movement && <><dt>Mecanismo</dt><dd>{sel.movement}</dd></>}
              <dt>Estado</dt><dd>{sel.condition ?? 'Novo'}</dd>
              <dt>Disponibilidade</dt><dd>{stockLabel(sel.stock)}</dd>
            </dl>
            <button className="cta" disabled={sel.stock === 0} onClick={() => add(sel)}>{sel.stock === 0 ? 'Esgotado' : 'Adicionar à sacola'}</button>
            {wa && <a className="ghost" href={`${wa}%20Tenho%20interesse%20no%20${encodeURIComponent(`${sel.brand} ${sel.model}`)}.`} target="_blank" rel="noreferrer">Perguntar sobre esta peça</a>}
          </div>
        </div>
      )}

      <aside className={`drawer left ${menu ? 'open' : ''}`} aria-hidden={!menu}>
        <div className="dh"><h2>Menu</h2><button onClick={() => setMenu(false)}>Fechar</button></div>
        <nav className="menu">
          <a href="#colecao" onClick={() => { setBrand('Todas'); setMenu(false) }}>Coleção</a>
          <p className="muted">Marcas</p>
          {brands.filter(b => b !== 'Todas').map(b => (
            <button key={b} onClick={() => { setBrand(b); setMenu(false); document.getElementById('colecao')?.scrollIntoView({ behavior: 'smooth' }) }}>{b}</button>
          ))}
          <a href="#atendimento" onClick={() => setMenu(false)}>Atendimento</a>
          {wa && <a href={wa} target="_blank" rel="noreferrer">WhatsApp</a>}
        </nav>
      </aside>

      <aside className={`drawer ${open ? 'open' : ''}`} aria-hidden={!open}>
        <div className="dh"><h2>{step === 'dados' ? 'Entrega' : 'Sua sacola'}</h2><button onClick={() => setOpen(false)}>Fechar</button></div>
        {step === 'sacola' ? (
          <>
            {!cart.length && <p className="muted">Sua sacola está vazia. Escolha uma peça na coleção.</p>}
            {cart.map(l => (
              <div key={l.p.id} className="line">
                <div><span className="brand">{l.p.brand}</span><br />{l.p.model}<br /><small>{l.qty} × {brl(l.p.price_cents)}</small></div>
                <button onClick={() => setCart(c => c.filter(x => x.p.id !== l.p.id))}>Remover</button>
              </div>
            ))}
            {!!cart.length && (
              <div>
                <p className="tot"><span>Subtotal</span><strong>{brl(total)}</strong></p>
                <p className="muted small">O frete é calculado no próximo passo.</p>
                <button className="cta full" onClick={() => setStep('dados')}>Continuar</button>
              </div>
            )}
          </>
        ) : (
          <form className="chk" onSubmit={pay}>
            <button type="button" className="back" onClick={() => setStep('sacola')}>← Voltar à sacola</button>
            <label>Nome completo<input required value={cli.nome} onChange={set('nome')} autoComplete="name" /></label>
            <label>E-mail<input required type="email" value={cli.email} onChange={set('email')} autoComplete="email" /></label>
            <label>WhatsApp (com DDD)<input required inputMode="tel" value={cli.telefone} onChange={set('telefone')} autoComplete="tel" /></label>
            <label>CEP<input required inputMode="numeric" value={cli.cep} onChange={e => onCep(e.target.value)} autoComplete="postal-code" /></label>
            <label>Rua<input required value={cli.rua} onChange={set('rua')} autoComplete="address-line1" /></label>
            <div className="row2">
              <label>Número<input required value={cli.numero} onChange={set('numero')} /></label>
              <label>Complemento<input value={cli.complemento} onChange={set('complemento')} /></label>
            </div>
            <label>Bairro<input required value={cli.bairro} onChange={set('bairro')} /></label>
            <div className="row2">
              <label>Cidade<input required value={cli.cidade} onChange={set('cidade')} /></label>
              <label>Estado<select required value={cli.uf} onChange={set('uf')}><option value="">—</option>{UFS.map(u => <option key={u}>{u}</option>)}</select></label>
            </div>
            <div className="sum">
              <p><span>Subtotal</span><span>{brl(total)}</span></p>
              <p><span>Frete</span><span>{!cli.uf ? 'informe o estado' : !quote ? 'calculando…' : quote.frete_cents === 0 ? 'Grátis' : brl(quote.frete_cents)}</span></p>
              <p className="tot"><span>Total</span><strong>{brl(quote ? quote.total_cents : total)}</strong></p>
            </div>
            {err && <p className="err" role="alert">{err}</p>}
            <button className="cta full" disabled={busy || !quote}>{busy ? 'Abrindo pagamento…' : 'Pagar com Pix ou cartão'}</button>
          </form>
        )}
      </aside>
    </>
  )
}
