-- ============================================================
-- Правила доступа Supabase (RLS) для сайта Альтер-Эго
-- Это справочная копия того, что уже выполнено в SQL Editor.
-- ВАЖНО: заново не запускайте, если всё уже сделано (будут ошибки «already exists»).
-- ============================================================

-- 1. Профили: убраны дубли правил
-- drop policy "Public profiles are viewable by everyone." on public.profiles;
-- drop policy "Users can update own profile." on public.profiles;

-- 2. Админы: отдельная таблица, в которую с сайта писать нельзя
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- Добавить админа (подставьте ID из Authentication → Users):
-- insert into public.admins (user_id) values ('ВАШ-ID');

-- 3. Новости: публиковать могут только админы
-- drop policy "Authenticated users can insert news." on public.news;
-- create policy "Only admins can insert news"
-- on public.news for insert to authenticated
-- with check (public.is_admin());

-- 4. Персонажи: is_public всегда да/нет
-- update public.characters set is_public = false where is_public is null;
-- alter table public.characters alter column is_public set default false;
-- alter table public.characters alter column is_public set not null;

-- 5. Персонажи: нельзя «передарить» своего персонажа другому
-- drop policy "Users can update their own characters." on public.characters;
-- create policy "Users can update their own characters."
-- on public.characters for update to authenticated
-- using (auth.uid() = user_id)
-- with check (auth.uid() = user_id);

-- ============================================================
-- ЕЩЁ НЕ СДЕЛАНО (см. план):
--  * вынести gm_emails из публичных карточек персонажей;
--  * публичные профили;
--  * таблица comments и её правила.
-- ============================================================
