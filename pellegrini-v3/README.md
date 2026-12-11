# Pellegrini
React + Vite + TS · Supabase (estoque) · Mercado Pago (Pix, débito, crédito) · Vercel

1. Supabase → SQL Editor → rode `supabase/schema.sql` e depois `supabase/migracao-v2.sql`.
2. Vercel → Settings → Environment Variables → preencha tudo de `.env.example`.
3. Estoque: edite a coluna `stock` na tabela `products`. A baixa é automática quando o Mercado Pago aprova o pagamento.
4. Logos e ícone ficam em `public/` (logo-pellegrini.png, pellegrini-nome.png, monograma.png, favicon.*).
