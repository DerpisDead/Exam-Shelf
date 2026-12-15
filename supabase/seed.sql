-- SYNTHETIC SAMPLE DATA, local development only (`supabase db reset`). Never load this into a real project.
-- One demo student with the classes, tests and practice history drawn in design/screens/src/kit.py.
-- Sign in locally as maya@example.test; the code arrives in the local Mailpit inbox (http://127.0.0.1:54324).

do $seed$
declare
  uid uuid := '11111111-1111-4111-8111-111111111111';
  c_ch uuid; c_us uuid; c_pc uuid; c_en uuid;
  t_chem4 uuid; t_chem3 uuid; t_chem2 uuid; t_chem1 uuid; t_pc3 uuid; t_us3 uuid; t_en1 uuid;
  s uuid; a uuid; q uuid; i int; n int; ok int;
  chem_stems text[][] := array[
    ['Mole ratios', 'How many moles of O₂ react with 3.0 mol of CH₄ in CH₄ + 2O₂ → CO₂ + 2H₂O?'],
    ['Limiting reagent', 'Which is the limiting reagent when 5.0 g of H₂ reacts with 32.0 g of O₂?'],
    ['Percent yield', 'A reaction should make 18.0 g of H₂O but makes 15.3 g. What is the percent yield?'],
    ['Balancing equations', 'Balance __Al + __O₂ → __Al₂O₃ and give the mole ratio of Al to Al₂O₃.'],
    ['Molar mass', 'Find the molar mass of Ca(NO₃)₂.'],
    ['Limiting reagent', '6.0 g of Mg reacts with 8.0 g of O₂. Which runs out first?'],
    ['Mole ratios', 'How many grams of O₂ are needed to burn 9.00 g of C₂H₆?'],
    ['Percent yield', '25.0 g of N₂ reacts with excess H₂ and 24.1 g of NH₃ forms. Find the percent yield.']
  ];
  hist record;
begin
  -- the account
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                          confirmation_token, recovery_token, email_change, email_change_token_new)
  values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', 'maya@example.test', '',
          now(), '{"provider":"email","providers":["email"]}', '{}', now() - interval '120 days', now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text, jsonb_build_object('sub', uid::text, 'email', 'maya@example.test', 'email_verified', true),
          'email', now(), now(), now());

  update public.profiles set first_name = 'Maya', last_name = 'Rodríguez', school_level = 'high', school_year = '11th', setup_done = true
  where id = uid;

  -- classes
  insert into public.classes (owner_id, name, teacher, period, code, color, position) values
    (uid, 'AP Chemistry', 'Mr. Okafor', '4th period', 'CH', 'cobalt', 0) returning id into c_ch;
  insert into public.classes (owner_id, name, teacher, period, code, color, position) values
    (uid, 'AP US History', 'Ms. Brennan', '2nd period', 'US', 'tomato', 1) returning id into c_us;
  insert into public.classes (owner_id, name, teacher, period, code, color, position) values
    (uid, 'Precalculus', 'Mrs. Lin', '6th period', 'PC', 'sun', 2) returning id into c_pc;
  insert into public.classes (owner_id, name, teacher, period, code, color, position) values
    (uid, 'English 11', 'Mr. Adeyemi', '1st period', 'EN', 'moss', 3) returning id into c_en;

  -- tests (typed source, so no page files are needed)
  insert into public.tests (owner_id, class_id, title, kind, teacher, taken_on, question_count, source, status, saved, topics, format, created_at)
  values (uid, c_ch, 'Unit 4 test: Stoichiometry', 'test', 'Mr. Okafor', '2026-10-14', 24, 'typed', 'ready', true,
          array['Mole ratios', 'Limiting reagent', 'Percent yield', 'Balancing equations'],
          '{"mc": 18, "short": 6, "points_total": 30, "style": "Numbers given to three significant figures; short answers ask to show the mole ratio."}',
          '2026-10-15') returning id into t_chem4;
  insert into public.tests (owner_id, class_id, title, kind, teacher, taken_on, question_count, source, status, saved, topics, format, created_at)
  values (uid, c_ch, 'Unit 3 quiz: The mole', 'quiz', 'Mr. Okafor', '2026-09-22', 10, 'typed', 'ready', true,
          array['Molar mass', 'Avogadro''s number'], '{"mc": 8, "short": 2}', '2026-09-23') returning id into t_chem3;
  insert into public.tests (owner_id, class_id, title, kind, teacher, taken_on, question_count, source, status, saved, topics, format, created_at)
  values (uid, c_ch, 'Unit 2 test: Atoms and the periodic table', 'test', 'Mr. Okafor', '2026-09-08', 20, 'typed', 'ready', true,
          array['Periodic trends', 'Electron configuration'], '{"mc": 16, "short": 4}', '2026-09-09') returning id into t_chem2;
  insert into public.tests (owner_id, class_id, title, kind, teacher, taken_on, question_count, source, status, saved, topics, format, created_at)
  values (uid, c_ch, 'Unit 1 quiz: Measurement', 'quiz', 'Mr. Okafor', '2026-08-27', 12, 'typed', 'ready', true,
          array['Significant figures', 'Unit conversion'], '{"mc": 10, "short": 2}', '2026-08-28') returning id into t_chem1;
  insert into public.tests (owner_id, class_id, title, kind, teacher, taken_on, question_count, source, status, saved, topics, format, created_at)
  values (uid, c_pc, 'Ch 3 quiz: Polynomial functions', 'quiz', 'Mrs. Lin', '2026-11-06', 12, 'typed', 'ready', true,
          array['Zeros of polynomials', 'End behavior'], '{"mc": 8, "short": 4}', '2026-11-07') returning id into t_pc3;
  insert into public.tests (owner_id, class_id, title, kind, teacher, taken_on, question_count, source, status, saved, topics, format, created_at)
  values (uid, c_us, 'Period 3 test: Revolution to Republic', 'test', 'Ms. Brennan', '2026-10-30', 35, 'typed', 'ready', true,
          array['Articles of Confederation', 'Constitutional debates', 'Revolutionary War'], '{"mc": 33, "short": 2}', '2026-10-31') returning id into t_us3;
  insert into public.tests (owner_id, class_id, title, kind, teacher, taken_on, question_count, source, status, saved, topics, format, created_at)
  values (uid, c_en, 'The Great Gatsby, ch. 1–3 quiz', 'quiz', 'Mr. Adeyemi', '2026-09-25', 15, 'typed', 'ready', true,
          array['Narration', 'Symbolism', 'Setting'], '{"mc": 12, "short": 3}', '2026-09-26') returning id into t_en1;

  -- a few questions from each test, so search and "same idea as" links have something to point at
  insert into public.test_questions (test_id, owner_id, number, page_no, type, stem, options, points, topic) values
    (t_chem4, uid, 1, 1, 'mc', 'How many grams of O₂ are needed to completely burn 12.0 g of CH₄?', '["24.0 g","48.0 g","64.0 g","96.0 g"]', 1, 'Mole ratios'),
    (t_chem4, uid, 2, 1, 'short', 'Balance: __Fe + __O₂ → __Fe₂O₃. Show the mole ratio you used.', '[]', 2, 'Balancing equations'),
    (t_chem4, uid, 3, 1, 'short', '25.0 g of N₂ reacts with excess H₂. How many grams of NH₃ form?', '[]', 2, 'Mole ratios'),
    (t_chem4, uid, 9, 2, 'mc', 'Identify the limiting reagent when 5.0 g H₂ reacts with 32.0 g O₂.', '["H₂","O₂","H₂O","Neither"]', 1, 'Limiting reagent'),
    (t_chem4, uid, 14, 2, 'mc', 'A reaction should produce 40.0 g of product but produces 34.0 g. What is the percent yield?', '["15%","34%","85%","118%"]', 1, 'Percent yield'),
    (t_chem3, uid, 1, 1, 'mc', 'How many molecules are in 0.250 mol of H₂O?', '["1.51 × 10²³","6.02 × 10²³","2.41 × 10²⁴","4.50"]', 1, 'Avogadro''s number'),
    (t_chem3, uid, 2, 1, 'short', 'Find the molar mass of Ca(NO₃)₂.', '[]', 2, 'Molar mass'),
    (t_chem2, uid, 1, 1, 'mc', 'Which element has the largest first ionization energy?', '["Na","Mg","Cl","Ar"]', 1, 'Periodic trends'),
    (t_chem2, uid, 2, 1, 'short', 'Write the electron configuration of Fe³⁺.', '[]', 2, 'Electron configuration'),
    (t_chem1, uid, 1, 1, 'mc', 'Report 0.004560 g with the correct number of significant figures.', '["2","3","4","6"]', 1, 'Significant figures'),
    (t_pc3, uid, 1, 1, 'short', 'Find all zeros of f(x) = x³ − 4x² − 7x + 10.', '[]', 2, 'Zeros of polynomials'),
    (t_us3, uid, 1, 1, 'mc', 'The Articles of Confederation were weak mainly because they', '["gave Congress no power to tax","created too strong a president","ended the slave trade","were never ratified"]', 1, 'Articles of Confederation'),
    (t_us3, uid, 2, 1, 'short', 'Use Federalist No. 10 to explain one argument for a large republic.', '[]', 3, 'Constitutional debates'),
    (t_en1, uid, 1, 1, 'mc', 'What does Nick notice first about the Buchanans'' house?', '["Its size","The lawn running to the door","The green light","The open windows"]', 1, 'Setting'),
    (t_en1, uid, 2, 1, 'short', 'What does the green light suggest at the end of chapter 1?', '[]', 2, 'Symbolism');

  update public.tests t set body_text = coalesce((select string_agg(number || '. ' || stem, E'\n' order by number) from public.test_questions where test_id = t.id), '')
  where owner_id = uid;

  -- AP Chemistry practice history: seven graded sets from Sep 15 to Dec 14 (screen 10)
  for hist in
    select * from (values
      (1, 'Unit 1: Measurement, set 1',      t_chem1, timestamptz '2026-09-15 16:10', 10, 7),
      (2, 'Unit 2: Atoms, set 1',            t_chem2, timestamptz '2026-09-29 19:40', 17, 13),
      (3, 'Unit 3: The mole, set 1',         t_chem3, timestamptz '2026-10-10 18:05', 16, 13),
      (4, 'Unit 3: The mole, set 2',         t_chem3, timestamptz '2026-11-03 20:20', 19, 14),
      (5, 'Unit 3: The mole, set 3',         t_chem3, timestamptz '2026-11-17 17:30', 20, 17),
      (6, 'Unit 4: Stoichiometry, set 2',    t_chem4, timestamptz '2026-11-30 15:55', 24, 21),
      (7, 'Unit 4: Stoichiometry, set 3',    t_chem4, timestamptz '2026-12-14 16:45', 24, 19)
    ) v(k, title, src, at, total, right_count)
  loop
    insert into public.practice_sets (owner_id, class_id, title, source_test_ids, length, time_limit_minutes, status, progress, created_at, ready_at)
    values (uid, c_ch, hist.title, array[hist.src], hist.total, 45, 'ready',
            jsonb_build_object('written', hist.total, 'total', hist.total, 'format_note', 'Same mix as Mr. Okafor''s tests'),
            hist.at - interval '1 day', hist.at - interval '1 day')
    returning id into s;
    insert into public.attempts (set_id, owner_id, status, current_q, started_at, submitted_at, graded_at, points, max_points, percent)
    values (s, uid, 'graded', hist.total, hist.at - interval '38 minutes', hist.at, hist.at, hist.right_count, hist.total,
            round(hist.right_count::numeric / hist.total * 100))
    returning id into a;
    for i in 1..hist.total loop
      n := ((i - 1) % array_length(chem_stems, 1)) + 1;
      insert into public.practice_questions (set_id, owner_id, number, type, stem, options, points, topic)
      values (s, uid, i, 'mc', chem_stems[n][2], '["A","B","C","D"]', 1, chem_stems[n][1])
      returning id into q;
      insert into public.practice_keys (question_id, set_id, owner_id, answer, explanation)
      values (q, s, uid, 'B', 'Synthetic sample answer.');
      -- misses fall on limiting reagent and balancing first, as in the screen 10 mock-up
      ok := case when i > hist.right_count then 0 else 1 end;
      insert into public.answers (attempt_id, question_id, owner_id, response, verdict, points_awarded)
      values (a, q, uid, case when ok = 1 then 'B' else 'A' end, case when ok = 1 then 'correct' else 'wrong' end, ok);
    end loop;
  end loop;

  -- Unit 4, set 4: in progress, 12 of 24 answered (screens 02 Keep going, 07, 08)
  insert into public.practice_sets (owner_id, class_id, title, source_test_ids, length, time_limit_minutes, status, progress, created_at, ready_at)
  values (uid, c_ch, 'Unit 4: Stoichiometry, set 4', array[t_chem4, t_chem3], 24, 45, 'ready',
          '{"written": 24, "total": 24, "format_note": "18 multiple choice, 6 short answer"}', now() - interval '1 day', now() - interval '1 day')
  returning id into s;
  insert into public.attempts (set_id, owner_id, status, current_q, time_left_seconds, started_at)
  values (s, uid, 'in_progress', 12, 31 * 60, now() - interval '20 hours') returning id into a;
  for i in 1..24 loop
    n := ((i - 1) % array_length(chem_stems, 1)) + 1;
    insert into public.practice_questions (set_id, owner_id, number, type, stem, options, points, topic)
    values (s, uid, i,
            case when i % 4 = 0 then 'short' else 'mc' end,
            chem_stems[n][2],
            case when i % 4 = 0 then '[]'::jsonb else '["24.0 g","48.0 g","64.0 g","96.0 g"]'::jsonb end,
            case when i % 4 = 0 then 2 else 1 end,
            chem_stems[n][1])
    returning id into q;
    insert into public.practice_keys (question_id, set_id, owner_id, answer, explanation, rubric)
    values (q, s, uid, case when i % 4 = 0 then 'Synthetic sample model answer.' else 'B' end, 'Synthetic sample explanation.', '');
    if i < 12 then
      insert into public.answers (attempt_id, question_id, owner_id, response)
      values (a, q, uid, case when i % 4 = 0 then 'Synthetic sample answer' else 'B' end);
    end if;
  end loop;

  -- Period 3, set 1: written, not started (screen 07 Ready for you)
  insert into public.practice_sets (owner_id, class_id, title, source_test_ids, length, time_limit_minutes, status, progress, created_at, ready_at)
  values (uid, c_us, 'Period 3: Revolution to Republic, set 1', array[t_us3], 35, 50, 'ready',
          '{"written": 35, "total": 35}', now() - interval '3 hours', now() - interval '3 hours')
  returning id into s;
  for i in 1..35 loop
    insert into public.practice_questions (set_id, owner_id, number, type, stem, options, points, topic)
    values (s, uid, i, 'mc', 'Under the Articles of Confederation, which power did Congress lack?',
            '["Declaring war","Making treaties","Collecting taxes","Coining money"]', 1, 'Articles of Confederation')
    returning id into q;
    insert into public.practice_keys (question_id, set_id, owner_id, answer, explanation)
    values (q, s, uid, 'C', 'Synthetic sample explanation.');
  end loop;

  -- Gatsby, set 1: graded 13 / 15 (screen 07 Recent results)
  insert into public.practice_sets (owner_id, class_id, title, source_test_ids, length, status, progress, created_at, ready_at)
  values (uid, c_en, 'Gatsby ch. 1–3, set 1', array[t_en1], 15, 'ready', '{"written": 15, "total": 15}', '2026-12-11', '2026-12-11')
  returning id into s;
  insert into public.attempts (set_id, owner_id, status, current_q, started_at, submitted_at, graded_at, points, max_points, percent)
  values (s, uid, 'graded', 15, '2026-12-12 19:00', '2026-12-12 19:25', '2026-12-12 19:25', 13, 15, 87) returning id into a;
  for i in 1..15 loop
    insert into public.practice_questions (set_id, owner_id, number, type, stem, options, points, topic)
    values (s, uid, i, 'mc', 'What does Nick''s description of East Egg suggest about the Buchanans?',
            '["They are new to wealth","They value appearances","They dislike Gatsby","They plan to move"]', 1,
            (array['Narration', 'Symbolism', 'Setting'])[1 + i % 3])
    returning id into q;
    insert into public.practice_keys (question_id, set_id, owner_id, answer, explanation) values (q, s, uid, 'B', 'Synthetic sample explanation.');
    insert into public.answers (attempt_id, question_id, owner_id, response, verdict, points_awarded)
    values (a, q, uid, case when i <= 13 then 'B' else 'D' end, case when i <= 13 then 'correct' else 'wrong' end, case when i <= 13 then 1 else 0 end);
  end loop;

  -- Precalculus Ch 3, set 1: graded 12 / 12
  insert into public.practice_sets (owner_id, class_id, title, source_test_ids, length, status, progress, created_at, ready_at)
  values (uid, c_pc, 'Ch 3: Polynomial functions, set 1', array[t_pc3], 12, 'ready', '{"written": 12, "total": 12}', '2026-11-10', '2026-11-10')
  returning id into s;
  insert into public.attempts (set_id, owner_id, status, current_q, started_at, submitted_at, graded_at, points, max_points, percent)
  values (s, uid, 'graded', 12, '2026-11-10 18:00', '2026-11-10 18:20', '2026-11-10 18:20', 12, 12, 100) returning id into a;
  for i in 1..12 loop
    insert into public.practice_questions (set_id, owner_id, number, type, stem, options, points, topic)
    values (s, uid, i, 'mc', 'How many real zeros does f(x) = x³ − 6x² + 11x − 6 have?', '["0","1","2","3"]', 1, 'Zeros of polynomials')
    returning id into q;
    insert into public.practice_keys (question_id, set_id, owner_id, answer, explanation) values (q, s, uid, 'D', 'Synthetic sample explanation.');
    insert into public.answers (attempt_id, question_id, owner_id, response, verdict, points_awarded)
    values (a, q, uid, 'D', 'correct', 1);
  end loop;
end
$seed$;
