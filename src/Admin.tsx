import { FormEvent, useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Product, brl, gallery, supabase } from './lib'
import './admin.css'

const BUCKET = 'relogios'
type Form = { id?: string; brand: string; model: string; price: string; stock: string; ref: string; case_mm: string; movement: string; condition: string; images: string[] }
const blank: Form = { brand: '', model: '', price: '', stock: '1', ref: '', case_mm: '', movement: 'Automático', condition: 'Novo', images: [] }
const toForm = (p: Product): Form => ({
  id: p.id, brand: p.brand, model: p.model, price: String(p.price_cents / 100), stock: String(p.stock), ref: p.ref ?? '',
  case_mm: p.case_mm ? String(p.case_mm) : '', movement: p.movement ?? 'Automático', condition: p.condition ?? 'Novo', images: gallery(p)
})
const pathOf = (u: string) => u.split(`/${BUCKET}/`)[1]
const paths = (urls: string[]) => urls.map(pathOf).filter((x): x is string => !!x)

// Reduz a foto (máx. 1800 px, WebP) antes de enviar: carrega rápido mesmo vindo do celular
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('Não consegui processar a imagem'))), 'image/webp', 0.86))
}

export default function Admin() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [ok, setOk] = useState<boolean | null>(null)

  useEffect(() => {
    document.title = 'Painel — Pellegrini'
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m)
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!session || !supabase) { setOk(null); return }
    supabase.rpc('is_admin').then(({ data }) => setOk(!!data))
  }, [session])

  if (!supabase) return <main className="adm"><p>Faltam as variáveis do Supabase (VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY).</p></main>
  if (session === undefined) return <main className="adm"><p className="muted">Carregando…</p></main>
  if (!session) return <Login />
  if (ok === null) return <main className="adm"><p className="muted">Verificando acesso…</p></main>
  if (!ok) return (
    <main className="adm"><p>Este usuário não tem permissão de administrador.</p>
      <button className="btn" onClick={() => supabase!.auth.signOut()}>Sair</button></main>
  )
  return <Panel />
}

function Login() {
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [err, setErr] = useState('')
  const go = async (e: FormEvent) => {
    e.preventDefault(); setErr('')
    const { error } = await supabase!.auth.signInWithPassword({ email, password: pw })
    if (error) setErr('E-mail ou senha incorretos.')
  }
  return (
    <main className="adm login">
      <form onSubmit={go}>
        <img src="/logo-pellegrini.png" alt="Pellegrini" />
        <label>E-mail<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="username" /></label>
        <label>Senha<input type="password" value={pw} onChange={e => setPw(e.target.value)} required autoComplete="current-password" /></label>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn gold">Entrar</button>
      </form>
    </main>
  )
}

function Panel() {
  const [list, setList] = useState<Product[]>([])
  const [form, setForm] = useState<Form | null>(null)
  const [msg, setMsg] = useState('')
  const [tab, setTab] = useState<'pecas' | 'pedidos'>('pecas')

  const load = useCallback(async () => {
    const { data, error } = await supabase!.from('products').select('*').order('brand')
    if (error) setMsg(error.message); else setList(data as Product[])
  }, [])
  useEffect(() => { load() }, [load])

  const bump = async (p: Product, d: number) => {
    const stock = Math.max(0, p.stock + d)
    const { error } = await supabase!.from('products').update({ stock }).eq('id', p.id)
    if (error) setMsg(error.message); else setList(l => l.map(x => (x.id === p.id ? { ...x, stock } : x)))
  }
  const del = async (p: Product) => {
    if (!confirm(`Excluir ${p.brand} ${p.model}? Não dá para desfazer.`)) return
    const { error } = await supabase!.from('products').delete().eq('id', p.id)
    if (error) { setMsg(error.message); return }
    const ps = paths(gallery(p)); if (ps.length) await supabase!.storage.from(BUCKET).remove(ps)
    load()
  }

  if (form) return <Editor init={form} brands={[...new Set(list.map(p => p.brand))]} onDone={() => { setForm(null); load() }} onCancel={() => setForm(null)} />

  return (
    <main className="adm">
      <header className="ah">
        <img src="/logo-pellegrini.png" alt="Pellegrini" className="alogo" />
        <div><a className="btn" href="/">Ver site</a><button className="btn" onClick={() => supabase!.auth.signOut()}>Sair</button></div>
      </header>
      <div className="tabs2">
        <button className={tab === 'pecas' ? 'on' : ''} onClick={() => setTab('pecas')}>Peças</button>
        <button className={tab === 'pedidos' ? 'on' : ''} onClick={() => setTab('pedidos')}>Pedidos</button>
      </div>
      {tab === 'pedidos' ? <Orders /> : <>
      <div className="bar2"><h1>Peças ({list.length})</h1><button className="btn gold" onClick={() => setForm(blank)}>Nova peça</button></div>
      {msg && <p className="err" role="alert">{msg}</p>}
      <ul className="rows">
        {list.map(p => (
          <li key={p.id}>
            <div className="th">{gallery(p)[0] ? <img src={gallery(p)[0]} alt="" /> : <span>sem foto</span>}</div>
            <div className="info"><strong>{p.brand}</strong> {p.model}<br /><span className="muted">{brl(p.price_cents)} · {gallery(p).length} foto(s)</span></div>
            <div className="stk" aria-label="Estoque">
              <button onClick={() => bump(p, -1)} aria-label="Diminuir estoque">−</button><b>{p.stock}</b><button onClick={() => bump(p, 1)} aria-label="Aumentar estoque">+</button>
            </div>
            <div><button className="btn" onClick={() => setForm(toForm(p))}>Editar</button><button className="btn danger" onClick={() => del(p)}>Excluir</button></div>
          </li>
        ))}
      </ul>
      {!list.length && <p className="muted">Nenhuma peça ainda. Clique em “Nova peça”.</p>}
      </>}
    </main>
  )
}

function Editor({ init, brands, onDone, onCancel }: { init: Form; brands: string[]; onDone: () => void; onCancel: () => void }) {
  const [f, setF] = useState<Form>(init)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [removed, setRemoved] = useState<string[]>([])
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { const v = e.target.value; setF(x => ({ ...x, [k]: v })) }

  const add = async (files: FileList | null) => {
    if (!files?.length) return
    const list = Array.from(files); setBusy(true); setErr('')
    try {
      for (const file of list) {
        const blob = await shrink(file); const path = `${crypto.randomUUID()}.webp`
        const { error } = await supabase!.storage.from(BUCKET).upload(path, blob, { contentType: 'image/webp', cacheControl: '31536000' })
        if (error) throw error
        const url = supabase!.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
        setF(x => ({ ...x, images: [...x.images, url] }))
      }
    } catch (e: any) { setErr(e.message || 'Não foi possível enviar a foto.') }
    setBusy(false)
  }
  const move = (i: number, d: number) => setF(x => {
    const a = [...x.images], j = i + d; if (j < 0 || j >= a.length) return x
    ;[a[i], a[j]] = [a[j], a[i]]; return { ...x, images: a }
  })
  const drop = (i: number) => { const u = f.images[i]; setRemoved(r => [...r, u]); setF(x => ({ ...x, images: x.images.filter((_, k) => k !== i) })) }

  const cancel = async () => { // apaga o que foi enviado mas não salvo
    const fresh = f.images.filter(u => !init.images.includes(u)); const ps = paths(fresh)
    if (ps.length) await supabase!.storage.from(BUCKET).remove(ps)
    onCancel()
  }
  const save = async (e: FormEvent) => {
    e.preventDefault(); setErr('')
    const price = Math.round(parseFloat(f.price.replace(',', '.')) * 100)
    if (!f.brand.trim() || !f.model.trim()) return setErr('Informe marca e modelo.')
    if (!(price > 0)) return setErr('Informe um preço válido.')
    setBusy(true)
    const row = {
      brand: f.brand.trim(), model: f.model.trim(), price_cents: price, stock: Math.max(0, parseInt(f.stock) || 0),
      ref: f.ref.trim() || null, case_mm: f.case_mm ? parseInt(f.case_mm) : null, movement: f.movement || null,
      condition: f.condition, images: f.images, image_url: f.images[0] ?? null
    }
    const q = supabase!.from('products')
    const { error } = f.id ? await q.update(row).eq('id', f.id) : await q.insert(row)
    if (error) { setErr(error.message); setBusy(false); return }
    const gone = paths(removed.filter(u => !f.images.includes(u))); if (gone.length) await supabase!.storage.from(BUCKET).remove(gone)
    setBusy(false); onDone()
  }

  return (
    <main className="adm">
      <form onSubmit={save} className="ed">
        <h1>{f.id ? 'Editar peça' : 'Nova peça'}</h1>
        <div className="g2">
          <label>Marca<input value={f.brand} onChange={set('brand')} list="marcas" required /><datalist id="marcas">{brands.map(b => <option key={b} value={b} />)}</datalist></label>
          <label>Modelo<input value={f.model} onChange={set('model')} required /></label>
          <label>Preço (R$)<input type="number" step="0.01" min="0" value={f.price} onChange={set('price')} required /></label>
          <label>Estoque<input type="number" min="0" value={f.stock} onChange={set('stock')} /></label>
          <label>Referência<input value={f.ref} onChange={set('ref')} /></label>
          <label>Caixa (mm)<input type="number" min="0" value={f.case_mm} onChange={set('case_mm')} /></label>
          <label>Mecanismo<select value={f.movement} onChange={set('movement')}><option>Automático</option><option>Manual</option><option>Quartzo</option></select></label>
          <label>Estado<select value={f.condition} onChange={set('condition')}><option>Novo</option><option>Seminovo</option></select></label>
        </div>

        <h2>Fotos</h2>
        <p className="muted">A primeira foto é a capa da vitrine. Use as setas para mudar a ordem.</p>
        <div className="gal">
          {f.images.map((u, i) => (
            <figure key={u}>
              <img src={u} alt={`Foto ${i + 1}`} />
              {i === 0 && <span className="cover">Capa</span>}
              <figcaption>
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Mover para trás">←</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === f.images.length - 1} aria-label="Mover para frente">→</button>
                <button type="button" onClick={() => drop(i)}>Remover</button>
              </figcaption>
            </figure>
          ))}
          <label className="up">{busy ? 'Enviando…' : '+ Adicionar fotos'}
            <input type="file" accept="image/*" multiple disabled={busy} onChange={e => { add(e.target.files); e.target.value = '' }} />
          </label>
        </div>

        {err && <p className="err" role="alert">{err}</p>}
        <div className="acts"><button type="button" className="btn" onClick={cancel} disabled={busy}>Cancelar</button><button className="btn gold" disabled={busy}>{busy ? 'Aguarde…' : 'Salvar peça'}</button></div>
      </form>
    </main>
  )
}

type Order = {
  id: string; numero: number; created_at: string; status: string; total_cents: number; shipping_cents: number
  items: { title: string; qty: number; price_cents: number }[]
  customer: { nome: string; email: string; telefone: string } | null
  address: { cep: string; rua: string; numero: string; complemento?: string; bairro: string; cidade: string; uf: string } | null
  payment_method?: string | null; tracking?: string | null
}
const STATUS: Record<string, string> = { pending: 'Aguardando pagamento', paid: 'Pago', shipped: 'Enviado' }
const METODO: Record<string, string> = { account_money: 'Saldo Mercado Pago', bank_transfer: 'Pix', credit_card: 'Cartão de crédito', debit_card: 'Cartão de débito', ticket: 'Boleto' }
const wpp = (t?: string) => { const d = (t ?? '').replace(/\D/g, ''); return d ? `https://wa.me/${d.length <= 11 ? '55' + d : d}` : '' }

function Orders() {
  const [list, setList] = useState<Order[]>([])
  const [flt, setFlt] = useState('paid')
  const [msg, setMsg] = useState('')
  const load = useCallback(async () => {
    const { data, error } = await supabase!.from('orders').select('*').order('created_at', { ascending: false }).limit(200)
    if (error) setMsg(error.message); else setList(data as Order[])
  }, [])
  useEffect(() => { load() }, [load])
  const count = (st: string) => list.filter(o => o.status === st).length
  const shown = flt === 'all' ? list : list.filter(o => o.status === flt)
  const ship = async (o: Order, tracking: string) => {
    const { error } = await supabase!.from('orders').update({ status: 'shipped', tracking: tracking.trim() || null, shipped_at: new Date().toISOString() }).eq('id', o.id)
    if (error) setMsg(error.message); else load()
  }
  return (
    <section>
      <div className="chips2">
        {([['paid', 'Para enviar'], ['shipped', 'Enviados'], ['pending', 'Aguardando pagamento'], ['all', 'Todos']] as const).map(([k, l]) => (
          <button key={k} className={flt === k ? 'on' : ''} onClick={() => setFlt(k)}>{l}{k !== 'all' ? ` (${count(k)})` : ''}</button>
        ))}
        <button onClick={load}>Atualizar</button>
      </div>
      {msg && <p className="err" role="alert">{msg}</p>}
      {shown.map(o => <OrderCard key={o.id} o={o} onShip={ship} />)}
      {!shown.length && <p className="muted">Nenhum pedido nesta lista.</p>}
    </section>
  )
}

function OrderCard({ o, onShip }: { o: Order; onShip: (o: Order, tracking: string) => void }) {
  const [tr, setTr] = useState('')
  const a = o.address, c = o.customer, link = wpp(c?.telefone)
  return (
    <article className="ord">
      <header>
        <strong>Pedido #{o.numero}</strong>
        <span className="muted">{new Date(o.created_at).toLocaleString('pt-BR')}</span>
        <span className={`badge ${o.status}`}>{STATUS[o.status] ?? o.status}</span>
        <b className="tot2">{brl(o.total_cents)}</b>
      </header>
      <div className="cols">
        <div>
          <h4>Cliente</h4>
          <p>{c?.nome}<br />{c?.email}<br />{link ? <a href={link} target="_blank" rel="noreferrer">{c?.telefone} · abrir WhatsApp</a> : c?.telefone}</p>
        </div>
        <div>
          <h4>Entrega</h4>
          {a ? <p>{a.rua}, {a.numero}{a.complemento ? ` — ${a.complemento}` : ''}<br />{a.bairro} · {a.cidade}/{a.uf}<br />CEP {a.cep}</p> : <p className="muted">sem endereço</p>}
        </div>
        <div>
          <h4>Itens</h4>
          <p>{o.items.map((i, k) => <span key={k}>{i.qty}× {i.title}<br /></span>)}
            <span className="muted">Frete: {o.shipping_cents ? brl(o.shipping_cents) : 'grátis'}{o.payment_method ? ` · ${METODO[o.payment_method] ?? o.payment_method}` : ''}</span></p>
        </div>
      </div>
      {o.status === 'paid' && (
        <div className="shipbox">
          <input placeholder="Código de rastreio (opcional)" value={tr} onChange={e => setTr(e.target.value)} aria-label="Código de rastreio" />
          <button className="btn gold" onClick={() => onShip(o, tr)}>Marcar como enviado</button>
        </div>
      )}
      {o.status === 'shipped' && o.tracking && <p className="muted">Rastreio: {o.tracking}</p>}
    </article>
  )
}
