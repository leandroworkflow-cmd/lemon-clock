# Lemon'clock
React + Vite + TS · Supabase (estoque) · Mercado Pago (Pix, débito, crédito) · Vercel

1. Supabase → SQL Editor → cole `supabase/schema.sql` e rode.
2. Vercel → Settings → Environment Variables → preencha tudo de `.env.example`.
3. Estoque: edite a coluna `stock` na tabela `products` (Supabase → Table Editor). A baixa é automática quando o Mercado Pago aprova o pagamento.
