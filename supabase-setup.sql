-- =====================================================================
-- Convite de Natal: configuração do Supabase
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em Run.
-- Pode rodar de novo sem problema: ele também atualiza um banco criado
-- pela versão anterior (foto opcional + coluna adm).
-- =====================================================================

-- 1) Tabela de convidados ---------------------------------------------
create table if not exists public.convidados (
  id            uuid primary key default gen_random_uuid(),
  nome_completo text        not null check (char_length(nome_completo) between 3 and 120),
  telefone      text        not null check (char_length(telefone) between 10 and 20),
  email         text        not null check (char_length(email) between 5 and 160 and position('@' in email) > 1),
  foto_url      text        check (foto_url is null or char_length(foto_url) <= 500),  -- opcional
  confirmado    boolean     not null default false,
  adm           boolean     not null default false,  -- true (1) = administrador, false (0) = convidado
  criado_em     timestamptz not null default now()
);

-- Atualização de bancos criados pela versão anterior
alter table public.convidados add column if not exists adm boolean not null default false;
alter table public.convidados alter column foto_url drop not null;

-- Um e-mail só pode aparecer uma vez
create unique index if not exists convidados_email_unico
  on public.convidados (lower(email));

-- 2) Função: "quem está logado é administrador?" ------------------------
-- Compara o e-mail do login (Supabase Auth) com a linha da tabela que tem adm = true.
create or replace function public.sou_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.convidados
    where adm = true
      and lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.sou_admin() from public, anon;
grant execute on function public.sou_admin() to authenticated;

-- 3) Segurança (RLS) ---------------------------------------------------
alter table public.convidados enable row level security;

revoke all on public.convidados from anon, authenticated;
grant insert on public.convidados to anon, authenticated;
grant select on public.convidados to authenticated;   -- só o admin passa pela regra abaixo

-- Visitante só consegue INSERIR confirmação (nunca como administrador)
drop policy if exists "visitante confirma presenca" on public.convidados;
create policy "visitante confirma presenca"
  on public.convidados
  for insert
  to anon, authenticated
  with check (confirmado = true and adm = false);

-- Somente o administrador logado consegue LER a tabela
drop policy if exists "admin le convidados" on public.convidados;
create policy "admin le convidados"
  on public.convidados
  for select
  to authenticated
  using (public.sou_admin());

-- 4) Visão pública: só o que aparece na árvore --------------------------
create or replace view public.convidados_publicos
  with (security_invoker = off) as
  select id, nome_completo, foto_url, criado_em
  from public.convidados
  where confirmado = true and adm = false;

revoke all on public.convidados_publicos from anon, authenticated;
grant select on public.convidados_publicos to anon, authenticated;

-- 5) Bucket de fotos de perfil -----------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "visitante envia foto" on storage.objects;
create policy "visitante envia foto"
  on storage.objects
  for insert
  to anon, authenticated
  with check (bucket_id = 'fotos' and lower(storage.extension(name)) = 'jpg');

-- 5b) Exclusão feita pelo administrador (botão "Excluir" do painel) -------
-- Sem isto o banco recusa a exclusão. Só o admin logado exclui, e nunca
-- consegue apagar a linha de um administrador.
grant delete on public.convidados to authenticated;

drop policy if exists "admin exclui convidados" on public.convidados;
create policy "admin exclui convidados"
  on public.convidados
  for delete
  to authenticated
  using (public.sou_admin() and adm = false);

-- ...e pode remover a foto da pessoa excluída no Storage
-- (o Storage exige permissão de ver o arquivo para poder apagá-lo)
drop policy if exists "admin ve fotos" on storage.objects;
create policy "admin ve fotos"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'fotos' and public.sou_admin());

drop policy if exists "admin apaga fotos" on storage.objects;
create policy "admin apaga fotos"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'fotos' and public.sou_admin());

-- 6) COMO CRIAR O ADMINISTRADOR (faça depois de rodar tudo acima) --------
-- a) Authentication > Users > Add user: informe o e-mail e a senha do
--    administrador (marque "Auto Confirm User"). A senha fica guardada de
--    forma criptografada pelo Supabase, e não na tabela convidados.
-- b) Ainda em Authentication, desligue o cadastro público de novos
--    usuários ("Allow new users to sign up"), para ninguém criar login.
-- c) Table Editor > convidados > Insert row, preenchendo:
--      nome_completo = seu nome, telefone = qualquer telefone com DDD,
--      email = o MESMO e-mail do passo (a), confirmado = false, adm = true.
-- No site, esse e-mail é o "usuário" do login.
