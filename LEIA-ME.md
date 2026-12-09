# Papo Reto — como colocar no ar

Site estático (HTML + JS) com login e banco no Supabase. Pode ser publicado no Vercel sem build.

## Arquivos
- `index.html`, `app.js`, `content.js`, `styles.css` — o app
- `config.js` — URL e chave do Supabase (preencher)
- `manifest.json`, `icon*.png`, `icon.svg` — para instalar no celular
- `supabase/schema.sql` — tabelas, regras de segurança e funções do painel

## Onde está publicado
- Site: https://marciosinfo-byte.github.io/papo-reto/ (GitHub Pages, branch `main`). Cada `git push` atualiza o site em 1 a 2 minutos.
- Banco: projeto Supabase **congresso-amar**. Tudo do Papo Reto usa o prefixo `pr_` (tabelas `pr_perfis`, `pr_progresso`, `pr_envios` e funções `pr_*`). O login é compartilhado com o app do congresso: quem se cadastra no Papo Reto aparece lá como "pendente", sem acesso.
- Para recuperar senha funcionar, `https://marciosinfo-byte.github.io/**` está nas Redirect URLs do Supabase.

## Bíblia
- Texto completo dentro do app: Bíblia Livre (BLIVRE), licença Creative Commons Atribuição 4.0 Brasil, arquivos em `biblia/` (um por livro). O crédito aparece no próprio app, como a licença exige.
- NVT, NTLH e NVI têm direitos autorais: o app abre o mesmo capítulo no site oficial do Bible.com.

## Novos desafios e estudos
- Os líderes criam, editam, publicam e apagam em Painel → Conteúdo (tabela `pr_trilhas`).
- `supabase/trilhas-exemplos.sql` tem os dois desafios de exemplo que já foram cadastrados.

## Líderes
O primeiro líder (Marcio) já está configurado. Novos líderes são promovidos pelo app (Painel → Líderes), depois de criarem a conta.

## Privacidade
- Os líderes veem só contagens: partes do estudo, dias do desafio, dilemas, sequência e último acesso.
- As respostas só chegam aos líderes quando o jovem toca em "Enviar para meu líder".
- Os dados da turma (aba Turma e porcentagens dos dilemas) são somados, sem nomes, e só aparecem com 3 ou mais respostas.
- Quem administra o projeto no Supabase consegue ver o banco inteiro pelo painel do Supabase. O app não mostra isso a ninguém.

## Se mudar o visual
O `styles.css` foi gerado com Tailwind 3.4. Se você adicionar classes novas, gere de novo:
`npx tailwindcss@3.4.17 -i in.css -o styles.css --content "index.html,app.js" --minify`
