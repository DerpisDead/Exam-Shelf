-- Exam Shelf, phase 1: one student's own shelf, practice sets, attempts.
-- Every row belongs to one student (owner_id) and row-level security keeps it private.
-- Phase 2 (study groups, shares) widens the read policies; it does not change these tables.

-- ---------------------------------------------------------------------------
-- helpers
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- profiles (screen 01 step 2, Me)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users on delete cascade,
  first_name    text not null default '' check (char_length(first_name) <= 60),
  last_name     text not null default '' check (char_length(last_name) <= 60),
  school_level  text check (school_level in ('middle', 'high', 'college')),
  school_year   text check (char_length(school_year) <= 20),
  setup_done    boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- A profile row exists for every account from the moment it is created.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- classes (screens 01 step 3, 02, 04)
-- ---------------------------------------------------------------------------
create table public.classes (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null default auth.uid() references auth.users on delete cascade,
  name         text not null check (char_length(name) between 1 and 80),
  teacher      text not null default '' check (char_length(teacher) <= 80),
  period       text not null default '' check (char_length(period) <= 30),
  code         text not null check (code ~ '^[A-Z0-9]{1,2}$'),
  color        text not null check (color in ('cobalt', 'tomato', 'sun', 'moss', 'plum', 'sky')),
  position     int not null default 0,
  archived_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  -- Screen 04: two classes may not share a code and colour.
  constraint classes_code_color_unique unique (owner_id, code, color)
);
create index classes_owner_idx on public.classes (owner_id, position);
create trigger classes_touch before update on public.classes
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- tests (screens 02-05)
-- ---------------------------------------------------------------------------
create table public.tests (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null default auth.uid() references auth.users on delete cascade,
  class_id        uuid references public.classes on delete set null,
  title           text not null default '' check (char_length(title) <= 160),
  kind            text not null default 'test' check (kind in ('test', 'quiz')),
  teacher         text not null default '' check (char_length(teacher) <= 80),
  taken_on        date,
  question_count  int check (question_count between 1 and 300),
  source          text not null check (source in ('scan', 'pdf', 'typed')),
  -- uploading: pages still going up; reading: Claude is reading them; ready; failed.
  status          text not null default 'uploading' check (status in ('uploading', 'reading', 'ready', 'failed')),
  read_error      text,
  -- false until the student confirms the details sheet ("Save to shelf").
  saved           boolean not null default false,
  -- what Claude read off the pages, kept so the details sheet can pre-fill and say what it couldn't find.
  detected        jsonb,
  topics          text[] not null default '{}',
  -- the teacher's format: {"mc": 18, "short": 6, "points_total": 50, "style": "..."}
  format          jsonb not null default '{}',
  page_count      int not null default 0,
  -- full text of the pages (OCR or typed), for search and for writing practice.
  body_text       text not null default '',
  search          tsvector,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index tests_owner_idx on public.tests (owner_id, created_at desc);
create index tests_class_idx on public.tests (class_id);
create index tests_search_idx on public.tests using gin (search);

create or replace function public.tests_search_refresh() returns trigger
language plpgsql as $$
begin
  new.search :=
    setweight(to_tsvector('english', coalesce(new.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(new.teacher, '') || ' ' || coalesce(array_to_string(new.topics, ' '), '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.body_text, '')), 'C');
  return new;
end $$;
create trigger tests_search before insert or update of title, teacher, topics, body_text on public.tests
  for each row execute function public.tests_search_refresh();
create trigger tests_touch before update on public.tests
  for each row execute function public.touch_updated_at();

-- A test can only be filed under one of its owner's own classes.
create or replace function public.check_class_owner() returns trigger
language plpgsql as $$
begin
  if new.class_id is not null and not exists (
    select 1 from public.classes c where c.id = new.class_id and c.owner_id = new.owner_id
  ) then
    raise exception 'class does not belong to this student' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger tests_class_owner before insert or update of class_id, owner_id on public.tests
  for each row execute function public.check_class_owner();

create table public.test_pages (
  id            uuid primary key default gen_random_uuid(),
  test_id       uuid not null references public.tests on delete cascade,
  owner_id      uuid not null default auth.uid() references auth.users on delete cascade,
  page_no       int not null check (page_no >= 1),
  storage_path  text not null,
  content_type  text not null check (content_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  ocr_text      text,
  unreadable    boolean not null default false,
  created_at    timestamptz not null default now(),
  unique (test_id, page_no)
);

create table public.test_questions (
  id        uuid primary key default gen_random_uuid(),
  test_id   uuid not null references public.tests on delete cascade,
  owner_id  uuid not null default auth.uid() references auth.users on delete cascade,
  number    int not null check (number >= 1),
  page_no   int,
  type      text not null check (type in ('mc', 'short')),
  stem      text not null,
  options   jsonb not null default '[]',
  points    numeric(6, 2) not null default 1,
  topic     text,
  unique (test_id, number)
);
create index test_questions_stem_idx on public.test_questions using gin (to_tsvector('english', stem));

-- ---------------------------------------------------------------------------
-- practice sets (screens 06, 07) — written by Claude in the write-practice function
-- ---------------------------------------------------------------------------
create table public.practice_sets (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null default auth.uid() references auth.users on delete cascade,
  class_id            uuid references public.classes on delete set null,
  title               text not null default '',
  source_test_ids     uuid[] not null check (cardinality(source_test_ids) between 1 and 12),
  length              int not null check (length between 1 and 60),
  mix                 text not null default 'same' check (mix in ('same', 'mc', 'short')),
  focus_topics        text[] not null default '{}',
  time_limit_minutes  int check (time_limit_minutes between 1 and 240),
  -- queued -> writing -> keying -> ready, or failed
  status              text not null default 'queued' check (status in ('queued', 'writing', 'keying', 'ready', 'failed')),
  -- {"written": 14, "total": 24, "format_note": "18 multiple choice, 6 short answer", "teachers": ["Mr. Okafor"]}
  progress            jsonb not null default '{}',
  error               text,
  created_at          timestamptz not null default now(),
  ready_at            timestamptz
);
create index practice_sets_owner_idx on public.practice_sets (owner_id, created_at desc);

create table public.practice_questions (
  id                  uuid primary key default gen_random_uuid(),
  set_id              uuid not null references public.practice_sets on delete cascade,
  owner_id            uuid not null references auth.users on delete cascade,
  number              int not null check (number >= 1),
  type                text not null check (type in ('mc', 'short')),
  stem                text not null,
  options             jsonb not null default '[]',
  points              numeric(6, 2) not null default 1,
  topic               text,
  source_question_id  uuid references public.test_questions on delete set null,
  unique (set_id, number)
);

-- The answer key lives in its own table so it can stay unreadable until the student submits.
create table public.practice_keys (
  question_id  uuid primary key references public.practice_questions on delete cascade,
  set_id       uuid not null references public.practice_sets on delete cascade,
  owner_id     uuid not null references auth.users on delete cascade,
  answer       text not null,
  explanation  text not null default '',
  rubric       text not null default ''
);
create index practice_keys_set_idx on public.practice_keys (set_id);

-- ---------------------------------------------------------------------------
-- attempts and answers (screens 08-10)
-- ---------------------------------------------------------------------------
create table public.attempts (
  id                 uuid primary key default gen_random_uuid(),
  set_id             uuid not null references public.practice_sets on delete cascade,
  owner_id           uuid not null default auth.uid() references auth.users on delete cascade,
  status             text not null default 'in_progress' check (status in ('in_progress', 'grading', 'graded')),
  current_q          int not null default 1,
  time_left_seconds  int,
  started_at         timestamptz not null default now(),
  submitted_at       timestamptz,
  graded_at          timestamptz,
  points             numeric(7, 2),
  max_points         numeric(7, 2),
  percent            numeric(5, 2),
  updated_at         timestamptz not null default now()
);
create index attempts_owner_idx on public.attempts (owner_id, started_at desc);
create index attempts_set_idx on public.attempts (set_id);
create trigger attempts_touch before update on public.attempts
  for each row execute function public.touch_updated_at();

create table public.answers (
  attempt_id       uuid not null references public.attempts on delete cascade,
  question_id      uuid not null references public.practice_questions on delete cascade,
  owner_id         uuid not null default auth.uid() references auth.users on delete cascade,
  response         text not null default '' check (char_length(response) <= 4000),
  updated_at       timestamptz not null default now(),
  -- filled by grading
  verdict          text check (verdict in ('correct', 'partial', 'wrong', 'blank')),
  points_awarded   numeric(6, 2),
  feedback         text,
  -- "I think my answer is right"
  appeal_reason    text check (char_length(appeal_reason) <= 1000),
  appeal_status    text check (appeal_status in ('pending', 'upheld', 'rejected')),
  appeal_feedback  text,
  primary key (attempt_id, question_id)
);
create trigger answers_touch before update on public.answers
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- row-level security
-- ---------------------------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.classes            enable row level security;
alter table public.tests              enable row level security;
alter table public.test_pages         enable row level security;
alter table public.test_questions     enable row level security;
alter table public.practice_sets      enable row level security;
alter table public.practice_questions enable row level security;
alter table public.practice_keys      enable row level security;
alter table public.attempts           enable row level security;
alter table public.answers            enable row level security;

-- Nobody signed out reads anything.
revoke all on all tables in schema public from anon;

-- Students write only the columns that are theirs to write. Claude's output (questions, keys,
-- grades) is written by the Edge Functions with the service role.
revoke all on public.profiles, public.classes, public.tests, public.test_pages, public.test_questions,
  public.practice_sets, public.practice_questions, public.practice_keys, public.attempts, public.answers
  from authenticated;

grant select, update (first_name, last_name, school_level, school_year, setup_done) on public.profiles to authenticated;
create policy "own profile" on public.profiles for select using (id = auth.uid());
create policy "own profile update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

grant select, insert, update, delete on public.classes to authenticated;
create policy "own classes" on public.classes for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

grant select, delete on public.tests to authenticated;
grant insert (id, owner_id, class_id, title, kind, teacher, taken_on, question_count, source, status, saved, topics, body_text, format, page_count) on public.tests to authenticated;
grant update (class_id, title, kind, teacher, taken_on, question_count, status, saved, topics, page_count, body_text, format) on public.tests to authenticated;
create policy "own tests" on public.tests for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

grant select, insert, delete on public.test_pages to authenticated;
create policy "own pages" on public.test_pages for all using (owner_id = auth.uid())
  with check (owner_id = auth.uid() and exists (select 1 from public.tests t where t.id = test_id and t.owner_id = auth.uid()));

-- Typed tests: the student writes the questions themselves.
grant select, insert, update, delete on public.test_questions to authenticated;
create policy "own test questions" on public.test_questions for all using (owner_id = auth.uid())
  with check (owner_id = auth.uid() and exists (select 1 from public.tests t where t.id = test_id and t.owner_id = auth.uid()));

grant select, delete on public.practice_sets to authenticated;
create policy "own sets read" on public.practice_sets for select using (owner_id = auth.uid());
create policy "own sets delete" on public.practice_sets for delete using (owner_id = auth.uid());

grant select on public.practice_questions to authenticated;
create policy "own set questions" on public.practice_questions for select using (owner_id = auth.uid());

-- The key opens only after the student has submitted an attempt on that set.
grant select on public.practice_keys to authenticated;
create policy "key after submit" on public.practice_keys for select using (
  owner_id = auth.uid() and exists (
    select 1 from public.attempts a
    where a.set_id = practice_keys.set_id and a.owner_id = auth.uid() and a.submitted_at is not null
  )
);

grant select, insert (id, set_id, owner_id, time_left_seconds), update (current_q, time_left_seconds), delete on public.attempts to authenticated;
create policy "own attempts read" on public.attempts for select using (owner_id = auth.uid());
create policy "own attempts insert" on public.attempts for insert with check (
  owner_id = auth.uid() and exists (select 1 from public.practice_sets s where s.id = set_id and s.owner_id = auth.uid() and s.status = 'ready')
);
-- Progress can be saved only while the attempt is still being taken.
create policy "own attempts progress" on public.attempts for update
  using (owner_id = auth.uid() and status = 'in_progress') with check (owner_id = auth.uid() and status = 'in_progress');
create policy "own attempts delete" on public.attempts for delete using (owner_id = auth.uid());

grant select, insert (attempt_id, question_id, owner_id, response), update (response) on public.answers to authenticated;
create policy "own answers read" on public.answers for select using (owner_id = auth.uid());
create policy "answer while taking" on public.answers for insert with check (
  owner_id = auth.uid() and exists (
    select 1 from public.attempts a join public.practice_questions q on q.set_id = a.set_id
    where a.id = attempt_id and q.id = question_id and a.owner_id = auth.uid() and a.status = 'in_progress'
  )
);
create policy "change answer while taking" on public.answers for update using (
  owner_id = auth.uid() and exists (select 1 from public.attempts a where a.id = attempt_id and a.status = 'in_progress')
) with check (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- views (security_invoker, so the policies above apply)
-- ---------------------------------------------------------------------------
-- Screen 02, 04: tests per class.
create view public.class_test_counts with (security_invoker = true) as
select c.id as class_id, count(t.id) filter (where t.saved) as test_count
from public.classes c
left join public.tests t on t.class_id = c.id
group by c.id;

-- Screens 02, 04, 05: best score, how many sets, last practiced, per source test.
create view public.test_practice_stats with (security_invoker = true) as
select t.id as test_id,
       max(a.percent) as best_percent,
       count(distinct ps.id) filter (where ps.status = 'ready') as set_count,
       max(a.submitted_at) as last_practiced
from public.tests t
left join public.practice_sets ps on t.id = any (ps.source_test_ids)
left join public.attempts a on a.set_id = ps.id and a.status = 'graded'
group by t.id;

-- Screens 09, 10: per-topic tallies for every graded attempt (blank and partial count as not right).
create view public.attempt_topic_tallies with (security_invoker = true) as
select a.id as attempt_id, a.set_id, ps.class_id, a.submitted_at,
       coalesce(nullif(pq.topic, ''), 'Other') as topic,
       count(*)::int as total,
       (count(*) filter (where ans.verdict = 'correct'))::int as correct
from public.attempts a
join public.practice_sets ps on ps.id = a.set_id
join public.practice_questions pq on pq.set_id = a.set_id
left join public.answers ans on ans.attempt_id = a.id and ans.question_id = pq.id
where a.status = 'graded'
group by a.id, a.set_id, ps.class_id, a.submitted_at, coalesce(nullif(pq.topic, ''), 'Other');

grant select on public.class_test_counts, public.test_practice_stats, public.attempt_topic_tallies to authenticated;

-- ---------------------------------------------------------------------------
-- search (screen 02): titles, teachers, topics and the text of the questions
-- ---------------------------------------------------------------------------
create or replace function public.search_shelf(q text, only_class uuid default null)
returns table (test_id uuid, title text, class_id uuid, teacher text, taken_on date,
               question_number int, snippet text, rank real)
language sql stable security invoker set search_path = public as $$
  with query as (select websearch_to_tsquery('english', q) as tsq)
  select * from (
    select distinct on (t.id)
           t.id, t.title, t.class_id, t.teacher, t.taken_on,
           tq.number,
           ts_headline('english', tq.stem, query.tsq, 'StartSel=<mark>,StopSel=</mark>,MaxWords=18,MinWords=8,ShortWord=2'),
           ts_rank(to_tsvector('english', tq.stem), query.tsq) + 0.5
    from public.test_questions tq
    join public.tests t on t.id = tq.test_id, query
    where t.saved and to_tsvector('english', tq.stem) @@ query.tsq
      and (only_class is null or t.class_id = only_class)
    order by t.id, ts_rank(to_tsvector('english', tq.stem), query.tsq) desc
  ) by_question
  union all
  select t.id, t.title, t.class_id, t.teacher, t.taken_on, null::int,
         ts_headline('english', t.title || ' · ' || array_to_string(t.topics, ', '), query.tsq, 'StartSel=<mark>,StopSel=</mark>,HighlightAll=true'),
         ts_rank(t.search, query.tsq)
  from public.tests t, query
  where t.saved and t.search @@ query.tsq
    and (only_class is null or t.class_id = only_class)
    and not exists (select 1 from public.test_questions tq where tq.test_id = t.id and to_tsvector('english', tq.stem) @@ query.tsq)
  order by 8 desc
  limit 40
$$;
grant execute on function public.search_shelf(text, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- storage: page photos and PDFs, private, one folder per student
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('test-pages', 'test-pages', false, 41943040, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

create policy "own page files read" on storage.objects for select to authenticated
  using (bucket_id = 'test-pages' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own page files write" on storage.objects for insert to authenticated
  with check (bucket_id = 'test-pages' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own page files update" on storage.objects for update to authenticated
  using (bucket_id = 'test-pages' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own page files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'test-pages' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- realtime: the app watches reading and writing progress
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.tests, public.practice_sets, public.attempts;
