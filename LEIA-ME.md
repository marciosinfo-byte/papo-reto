# Papo Reto — como colocar no ar

Site estático (HTML + JS) com login e banco no Supabase. Pode ser publicado no Vercel sem build.

## Arquivos
- `index.html`, `app.js`, `content.js`, `styles.css` — o app
- `config.js` — URL e chave do Supabase (preencher)
- `manifest.json`, `icon*.png`, `icon.svg` — para instalar no celular
- `supabase/schema.sql` — tabelas, regras de segurança e funções do painel

## 1. Banco (Supabase)
1. Crie o projeto `papo-reto` (região São Paulo).
2. SQL Editor → cole `supabase/schema.sql` → Run.
3. Authentication → Sign In / Providers → Email: desligue **Confirm email** (o e-mail grátis do Supabase só manda poucas mensagens por hora; com a turma toda se cadastrando junto, muitos ficariam sem o link).
4. Authentication → URL Configuration: em **Site URL** e **Redirect URLs**, coloque o endereço do Vercel (ex.: `https://papo-reto.vercel.app`).
5. Project Settings → API: copie a **URL** e a chave **publishable/anon** para o `config.js`.

## 2. Site (Vercel)
1. Crie um repositório no GitHub e envie todos os arquivos desta pasta (Add file → Upload files).
2. No Vercel: Add New → Project → importe o repositório → Framework: **Other** → Deploy.

## 3. Primeiro líder
Cadastre-se no app e rode no SQL Editor (trocando o e-mail):

```sql
update public.profiles set papel = 'lider'
where id = (select id from auth.users where email = 'seu@email.com');
```

Depois disso, novos líderes são promovidos pelo próprio app (Painel → Líderes).

## Privacidade
- Os líderes veem só contagens: partes do estudo, dias do desafio, dilemas, sequência e último acesso.
- As respostas só chegam aos líderes quando o jovem toca em "Enviar para meu líder".
- Os dados da turma (aba Turma e porcentagens dos dilemas) são somados, sem nomes, e só aparecem com 3 ou mais respostas.
- Quem administra o projeto no Supabase consegue ver o banco inteiro pelo painel do Supabase. O app não mostra isso a ninguém.

## Se mudar o visual
O `styles.css` foi gerado com Tailwind 3.4. Se você adicionar classes novas, gere de novo:
`npx tailwindcss@3.4.17 -i in.css -o styles.css --content "index.html,app.js" --minify`
