-- Privacy checks: run with `npx supabase test db`.
begin;
select plan(19);

-- two students
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@example.test', '', '{}', '{}', now(), now()),
       ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'b@example.test', '', '{}', '{}', now(), now());

select ok(exists (select 1 from public.profiles where id = 'aaaaaaaa-0000-4000-8000-000000000001'), 'a profile is created with each account');

-- Student A files a test
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
insert into public.classes (id, name, teacher, code, color) values ('c0000000-0000-4000-8000-00000000000a', 'AP Chemistry', 'Mr. Okafor', 'CH', 'cobalt');
insert into public.tests (id, class_id, title, source, status, saved)
values ('70000000-0000-4000-8000-00000000000a', 'c0000000-0000-4000-8000-00000000000a', 'Unit 4 test', 'typed', 'ready', true);
insert into public.test_questions (test_id, number, type, stem) values ('70000000-0000-4000-8000-00000000000a', 1, 'mc', 'Which runs out first?');
select is((select count(*)::int from public.tests), 1, 'A sees their own test');

-- Student B sees none of it
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}';
select is((select count(*)::int from public.tests), 0, 'B cannot see A''s tests');
select is((select count(*)::int from public.classes), 0, 'B cannot see A''s classes');
select is((select count(*)::int from public.test_questions), 0, 'B cannot see A''s questions');
select is((select count(*)::int from public.search_shelf('runs out')), 0, 'B''s search does not find A''s tests');
select throws_ok(
  $$insert into public.tests (class_id, title, source) values ('c0000000-0000-4000-8000-00000000000a', 'sneaky', 'typed')$$,
  '42501', null, 'B cannot file a test under A''s class');
select throws_ok(
  $$insert into public.tests (owner_id, title, source) values ('aaaaaaaa-0000-4000-8000-000000000001', 'sneaky', 'typed')$$,
  '42501', null, 'B cannot create a test owned by A');

-- Claude writes a set for A (the Edge Function uses the service role)
reset role;
insert into public.practice_sets (id, owner_id, title, source_test_ids, length, status)
values ('50000000-0000-4000-8000-00000000000a', 'aaaaaaaa-0000-4000-8000-000000000001', 'Unit 4, set 1', array['70000000-0000-4000-8000-00000000000a'::uuid], 1, 'ready');
insert into public.practice_questions (id, set_id, owner_id, number, type, stem, options)
values ('90000000-0000-4000-8000-00000000000a', '50000000-0000-4000-8000-00000000000a', 'aaaaaaaa-0000-4000-8000-000000000001', 1, 'mc', 'Which runs out first?', '["H2","O2"]');
insert into public.practice_keys (question_id, set_id, owner_id, answer)
values ('90000000-0000-4000-8000-00000000000a', '50000000-0000-4000-8000-00000000000a', 'aaaaaaaa-0000-4000-8000-000000000001', 'B');

set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
select is((select count(*)::int from public.practice_questions), 1, 'A sees the questions of their set');
select is((select count(*)::int from public.practice_keys), 0, 'the answer key is hidden before submitting');
insert into public.attempts (id, set_id) values ('a0000000-0000-4000-8000-00000000000a', '50000000-0000-4000-8000-00000000000a');
insert into public.answers (attempt_id, question_id, response) values ('a0000000-0000-4000-8000-00000000000a', '90000000-0000-4000-8000-00000000000a', 'A');
select throws_ok($$update public.attempts set percent = 100$$, '42501', null, 'A cannot write their own score');
select throws_ok($$update public.answers set verdict = 'correct'$$, '42501', null, 'A cannot grade their own answer');
select throws_ok($$insert into public.practice_keys (question_id, set_id, owner_id, answer) values ('90000000-0000-4000-8000-00000000000a', '50000000-0000-4000-8000-00000000000a', 'aaaaaaaa-0000-4000-8000-000000000001', 'A')$$,
  '42501', null, 'A cannot write an answer key');

-- grading submits the attempt
reset role;
update public.attempts set status = 'graded', submitted_at = now() where id = 'a0000000-0000-4000-8000-00000000000a';
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
select is((select count(*)::int from public.practice_keys), 1, 'the answer key opens after submitting');
update public.answers set response = 'B';
reset role;
select is((select response from public.answers where attempt_id = 'a0000000-0000-4000-8000-00000000000a'), 'A', 'answers cannot change after submitting');

-- B still sees nothing
set local role authenticated;
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}';
select is((select count(*)::int from public.practice_keys) + (select count(*)::int from public.attempts) + (select count(*)::int from public.answers), 0,
  'B cannot see A''s keys, attempts or answers');

-- page files: one folder per student
reset role;
insert into storage.objects (bucket_id, name, owner_id) values ('test-pages', 'aaaaaaaa-0000-4000-8000-000000000001/70000000-0000-4000-8000-00000000000a/1.jpg', 'aaaaaaaa-0000-4000-8000-000000000001');
set local role authenticated;
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}';
select is((select count(*)::int from storage.objects where bucket_id = 'test-pages'), 0, 'B cannot list A''s page files');
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
select is((select count(*)::int from storage.objects where bucket_id = 'test-pages'), 1, 'A can list their own page files');

-- signed out
reset role;
set local role anon;
select throws_ok($$select count(*) from public.tests$$, '42501', null, 'signed-out visitors read nothing');

select * from finish();
rollback;
