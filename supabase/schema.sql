-- Papo Reto — banco de dados (Supabase / Postgres)
-- Instalado junto com outro app no mesmo projeto: tudo do Papo Reto começa com pr_.
-- Privacidade: o líder vê progresso (contagens) de todos os jovens,
-- mas as respostas só quando o jovem envia. Estatísticas da turma são anônimas
-- e só aparecem com 3 ou mais respostas.

-- PERFIS ---------------------------------------------------------------
create table if not exists public.pr_perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '',
  papel text not null default 'jovem' check (papel in ('jovem','lider')),
  criado_em timestamptz not null default now()
);
alter table public.pr_perfis enable row level security;

create or replace function public.pr_is_lider()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.pr_perfis where id = auth.uid() and papel = 'lider');
$$;

drop policy if exists "perfil proprio ou lider" on public.pr_perfis;
create policy "perfil proprio ou lider" on public.pr_perfis for select to authenticated
  using (id = auth.uid() or public.pr_is_lider());
drop policy if exists "atualiza proprio perfil" on public.pr_perfis;
create policy "atualiza proprio perfil" on public.pr_perfis for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- só o nome pode ser alterado pelo próprio usuário (nunca o papel)
revoke all on public.pr_perfis from anon;
revoke insert, update, delete on public.pr_perfis from authenticated;
grant select on public.pr_perfis to authenticated;
grant update (nome) on public.pr_perfis to authenticated;

-- PROGRESSO (estado privado do jovem) ---------------------------------
create table if not exists public.pr_progresso (
  user_id uuid primary key references auth.users(id) on delete cascade,
  estado jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);
alter table public.pr_progresso enable row level security;

drop policy if exists "progresso proprio - ler" on public.pr_progresso;
create policy "progresso proprio - ler" on public.pr_progresso for select to authenticated using (user_id = auth.uid());
drop policy if exists "progresso proprio - criar" on public.pr_progresso;
create policy "progresso proprio - criar" on public.pr_progresso for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "progresso proprio - salvar" on public.pr_progresso;
create policy "progresso proprio - salvar" on public.pr_progresso for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.pr_progresso from anon;
grant select, insert, update on public.pr_progresso to authenticated;

-- ENVIOS (o que o jovem escolhe mandar ao líder) -----------------------
create table if not exists public.pr_envios (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  conteudo text not null check (char_length(conteudo) between 1 and 20000),
  lido boolean not null default false,
  criado_em timestamptz not null default now()
);
alter table public.pr_envios enable row level security;
drop policy if exists "envio proprio ou lider - ler" on public.pr_envios;
create policy "envio proprio ou lider - ler" on public.pr_envios for select to authenticated
  using (user_id = auth.uid() or public.pr_is_lider());
drop policy if exists "envio proprio - criar" on public.pr_envios;
create policy "envio proprio - criar" on public.pr_envios for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "lider marca lido" on public.pr_envios;
create policy "lider marca lido" on public.pr_envios for update to authenticated using (public.pr_is_lider()) with check (public.pr_is_lider());
revoke all on public.pr_envios from anon;
grant select, insert on public.pr_envios to authenticated;
grant update (lido) on public.pr_envios to authenticated;
create index if not exists pr_envios_user_idx on public.pr_envios(user_id, criado_em desc);

-- CONTAGENS (usadas pelo app e pelo painel) ---------------------------
create or replace function public.pr_estudo_partes(e jsonb)
returns int language sql immutable as $$
  select (select count(*)::int from jsonb_object_keys(coalesce(e->'answers','{}'::jsonb)) k
          where k in ('motivacao','tempo','riscos','terreno'))
       + case when (select count(*) from jsonb_object_keys(coalesce(e->'raiox','{}'::jsonb))) >= 4 then 1 else 0 end;
$$;

-- painel do líder: progresso de cada jovem, sem respostas
create or replace function public.pr_painel_jovens()
returns table (id uuid, nome text, papel text, criado_em timestamptz, estudo int, desafio int,
               dilemas int, sequencia int, ultima_atividade date, atualizado_em timestamptz,
               checkpoint boolean, envios_nao_lidos int, total_envios int)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.pr_is_lider() then raise exception 'acesso restrito a líderes'; end if;
  return query
  select p.id, p.nome, p.papel, p.criado_em,
         public.pr_estudo_partes(g.estado),
         coalesce(jsonb_array_length(g.estado->'done'), 0),
         (select count(*)::int from jsonb_object_keys(coalesce(g.estado->'sim','{}'::jsonb))),
         case when (g.estado->>'ultimo')::date >= (now() at time zone 'America/Sao_Paulo')::date - 1
              then coalesce((g.estado->>'seq')::int, 0) else 0 end,
         (g.estado->>'ultimo')::date,
         g.atualizado_em,
         coalesce((g.estado->'check'->>'c1')::boolean, false) and coalesce((g.estado->'check'->>'c2')::boolean, false),
         (select count(*)::int from public.pr_envios v where v.user_id = p.id and not v.lido),
         (select count(*)::int from public.pr_envios v where v.user_id = p.id)
  from public.pr_perfis p left join public.pr_progresso g on g.user_id = p.id
  order by p.nome;
end $$;

-- estatísticas anônimas da turma (só líderes): escolhas do estudo e raio-x
create or replace function public.pr_estatisticas_turma()
returns table (grupo text, opcao text, total int)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.pr_is_lider() then raise exception 'acesso restrito a líderes'; end if;
  return query
  with r as (
    select 'estudo:' || a.key as grupo, a.value #>> '{}' as opcao
      from public.pr_progresso g join public.pr_perfis p on p.id = g.user_id and p.papel = 'jovem',
           jsonb_each(coalesce(g.estado->'answers','{}'::jsonb)) a
    union all
    select 'raiox:' || x.key, x.value #>> '{}'
      from public.pr_progresso g join public.pr_perfis p on p.id = g.user_id and p.papel = 'jovem',
           jsonb_each(coalesce(g.estado->'raiox','{}'::jsonb)) x
  ), t as (select r.grupo, count(*) n from r group by r.grupo)
  select r.grupo, r.opcao, count(*)::int
    from r join t on t.grupo = r.grupo
   where t.n >= 3
   group by r.grupo, r.opcao;
end $$;

-- dados da turma para todos (anônimos): total de dias feitos e escolhas nos dilemas
create or replace function public.pr_turma_resumo()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'jovens', (select count(*) from public.pr_progresso g join public.pr_perfis p on p.id = g.user_id where p.papel = 'jovem'),
    'dias', (select coalesce(sum(jsonb_array_length(coalesce(g.estado->'done','[]'::jsonb))), 0)
               from public.pr_progresso g join public.pr_perfis p on p.id = g.user_id where p.papel = 'jovem'),
    'dilemas', coalesce((
      select jsonb_object_agg(k, v) from (
        select s.key k, jsonb_object_agg(s.opc, s.n) v from (
          select d.key, d.value #>> '{}' opc, count(*) n
            from public.pr_progresso g join public.pr_perfis p on p.id = g.user_id and p.papel = 'jovem',
                 jsonb_each(coalesce(g.estado->'sim','{}'::jsonb)) d
           group by d.key, d.value #>> '{}'
        ) s
        where (select count(*) from public.pr_progresso g2 join public.pr_perfis p2 on p2.id = g2.user_id and p2.papel = 'jovem'
                where g2.estado->'sim' ? s.key) >= 3
        group by s.key) z), '{}'::jsonb)
  )
  where auth.uid() is not null;
$$;

-- líder promove/remove outro líder
create or replace function public.pr_definir_papel(alvo uuid, novo text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.pr_is_lider() then raise exception 'acesso restrito a líderes'; end if;
  if novo not in ('jovem','lider') then raise exception 'papel inválido'; end if;
  if alvo = auth.uid() and novo <> 'lider' then raise exception 'você não pode remover o seu próprio acesso de líder'; end if;
  update public.pr_perfis set papel = novo where id = alvo;
end $$;

-- ao entrar no app: cria o perfil e o progresso do Papo Reto (só para quem usa este app)
create or replace function public.pr_entrar(p_nome text default null)
returns public.pr_perfis language plpgsql security definer set search_path = public as $$
declare r public.pr_perfis;
begin
  if auth.uid() is null then raise exception 'não autenticado'; end if;
  insert into public.pr_perfis (id, nome)
  select u.id, left(coalesce(nullif(trim(p_nome), ''), nullif(trim(u.raw_user_meta_data->>'nome'), ''), split_part(u.email, '@', 1)), 80)
    from auth.users u where u.id = auth.uid()
  on conflict (id) do nothing;
  insert into public.pr_progresso (user_id) values (auth.uid()) on conflict (user_id) do nothing;
  select * into r from public.pr_perfis where id = auth.uid();
  return r;
end $$;

revoke execute on function public.pr_painel_jovens(), public.pr_estatisticas_turma(), public.pr_turma_resumo(),
  public.pr_definir_papel(uuid, text), public.pr_is_lider(), public.pr_estudo_partes(jsonb), public.pr_entrar(text) from public, anon;
grant execute on function public.pr_painel_jovens(), public.pr_estatisticas_turma(), public.pr_turma_resumo(),
  public.pr_definir_papel(uuid, text), public.pr_is_lider(), public.pr_entrar(text) to authenticated;

-- PRIMEIRO LÍDER: depois de se cadastrar no app, rode (trocando o e-mail):
-- update public.pr_perfis set papel = 'lider' where id = (select id from auth.users where email = 'seu@email.com');

-- CORREÇÃO (09/12): datas vazias no estado não quebram mais o painel
create or replace function public.pr_data(t text)
returns date language plpgsql immutable set search_path = public as $$
begin
  if t is null or t !~ '^\d{4}-\d{2}-\d{2}' then return null; end if;
  return left(t, 10)::date;
exception when others then return null;
end $$;
revoke execute on function public.pr_data(text) from public, anon;

create or replace function public.pr_painel_jovens()
returns table (id uuid, nome text, papel text, criado_em timestamptz, estudo int, desafio int,
               dilemas int, sequencia int, ultima_atividade date, atualizado_em timestamptz,
               checkpoint boolean, envios_nao_lidos int, total_envios int)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.pr_is_lider() then raise exception 'acesso restrito a líderes'; end if;
  return query
  select p.id, p.nome, p.papel, p.criado_em,
         public.pr_estudo_partes(g.estado),
         case when jsonb_typeof(g.estado->'done') = 'array' then jsonb_array_length(g.estado->'done') else 0 end,
         case when jsonb_typeof(g.estado->'sim') = 'object' then (select count(*)::int from jsonb_object_keys(g.estado->'sim')) else 0 end,
         case when public.pr_data(g.estado->>'ultimo') >= (now() at time zone 'America/Sao_Paulo')::date - 1
              then coalesce(nullif(g.estado->>'seq', '')::int, 0) else 0 end,
         public.pr_data(g.estado->>'ultimo'),
         g.atualizado_em,
         coalesce((g.estado->'check'->>'c1') = 'true', false) and coalesce((g.estado->'check'->>'c2') = 'true', false),
         (select count(*)::int from public.pr_envios v where v.user_id = p.id and not v.lido),
         (select count(*)::int from public.pr_envios v where v.user_id = p.id)
  from public.pr_perfis p left join public.pr_progresso g on g.user_id = p.id
  order by p.nome;
end $$;

-- ALTERAÇÃO (09/12): "riscos" aceita mais de uma opção; estatística conta pessoas distintas
drop function if exists public.pr_estatisticas_turma();
create function public.pr_estatisticas_turma()
returns table (grupo text, opcao text, total int, pessoas int)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.pr_is_lider() then raise exception 'acesso restrito a líderes'; end if;
  return query
  with r as (
    select g.user_id, 'estudo:' || a.key as grupo, x.opcao
      from public.pr_progresso g join public.pr_perfis p on p.id = g.user_id and p.papel = 'jovem',
           jsonb_each(case when jsonb_typeof(g.estado->'answers') = 'object' then g.estado->'answers' else '{}'::jsonb end) a,
           lateral (select jsonb_array_elements_text(a.value) as opcao where jsonb_typeof(a.value) = 'array'
                    union all select a.value #>> '{}' where jsonb_typeof(a.value) = 'string') x
    union all
    select g.user_id, 'raiox:' || x.key, x.value #>> '{}'
      from public.pr_progresso g join public.pr_perfis p on p.id = g.user_id and p.papel = 'jovem',
           jsonb_each(case when jsonb_typeof(g.estado->'raiox') = 'object' then g.estado->'raiox' else '{}'::jsonb end) x
  ), t as (select r.grupo, count(distinct r.user_id)::int n from r group by r.grupo)
  select r.grupo, r.opcao, count(*)::int, t.n
    from r join t on t.grupo = r.grupo
   where t.n >= 3
   group by r.grupo, r.opcao, t.n;
end $$;
revoke execute on function public.pr_estatisticas_turma() from public, anon;
grant execute on function public.pr_estatisticas_turma() to authenticated;
-- Novos estudos e desafios (criados pelos líderes no app)
create table if not exists public.pr_trilhas (
  id uuid primary key default gen_random_uuid(),
  tipo text not null default 'desafio' check (tipo in ('desafio','estudo')),
  titulo text not null check (char_length(titulo) between 1 and 120),
  descricao text not null default '' check (char_length(descricao) <= 2000),
  dias jsonb not null default '[]'::jsonb check (jsonb_typeof(dias) = 'array' and jsonb_array_length(dias) <= 60),
  publicada boolean not null default false,
  ordem int not null default 100,
  criado_por uuid references auth.users(id) on delete set null default auth.uid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.pr_trilhas enable row level security;
drop policy if exists "ver trilhas publicadas" on public.pr_trilhas;
create policy "ver trilhas publicadas" on public.pr_trilhas for select to authenticated
  using ((publicada and exists (select 1 from public.pr_perfis where id = auth.uid())) or public.pr_is_lider());
drop policy if exists "lider cria trilha" on public.pr_trilhas;
create policy "lider cria trilha" on public.pr_trilhas for insert to authenticated with check (public.pr_is_lider());
drop policy if exists "lider edita trilha" on public.pr_trilhas;
create policy "lider edita trilha" on public.pr_trilhas for update to authenticated using (public.pr_is_lider()) with check (public.pr_is_lider());
drop policy if exists "lider apaga trilha" on public.pr_trilhas;
create policy "lider apaga trilha" on public.pr_trilhas for delete to authenticated using (public.pr_is_lider());
revoke all on public.pr_trilhas from anon;
grant select, insert, update, delete on public.pr_trilhas to authenticated;

-- progresso de cada jovem em cada trilha (só contagens, sem anotações)
create or replace function public.pr_painel_trilhas()
returns table (trilha_id uuid, user_id uuid, feitos int)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.pr_is_lider() then raise exception 'acesso restrito a líderes'; end if;
  return query
  select (t.key)::uuid, g.user_id,
         case when jsonb_typeof(t.value->'done') = 'array' then jsonb_array_length(t.value->'done') else 0 end
    from public.pr_progresso g,
         jsonb_each(case when jsonb_typeof(g.estado->'trilhas') = 'object' then g.estado->'trilhas' else '{}'::jsonb end) t
   where t.key ~ '^[0-9a-f-]{36}$';
end $$;
revoke execute on function public.pr_painel_trilhas() from public, anon;
grant execute on function public.pr_painel_trilhas() to authenticated;
