-- Small, curated starter set. Stable identifiers make this migration repeat-safe.
insert into public.vocabulary(id,language_id,lemma,ipa,part_of_speech,definition,cefr_level,difficulty,origin,status) values
('a0000000-0000-4000-8000-000000000001','11111111-1111-1111-1111-111111111111','learn','/lɜːn/','verb','To gain knowledge or skill through study, experience, or instruction.','A1','easy','seed','published'),
('a0000000-0000-4000-8000-000000000002','11111111-1111-1111-1111-111111111111','improve','/ɪmˈpruːv/','verb','To become better, or to make something better.','A2','easy','seed','published'),
('a0000000-0000-4000-8000-000000000003','11111111-1111-1111-1111-111111111111','opportunity','/ˌɒpəˈtjuːnəti/','noun','A situation that makes it possible to do something.','B1','medium','seed','published'),
('a0000000-0000-4000-8000-000000000004','11111111-1111-1111-1111-111111111111','achieve','/əˈtʃiːv/','verb','To succeed in reaching a goal, especially through effort.','B1','medium','seed','published'),
('a0000000-0000-4000-8000-000000000005','11111111-1111-1111-1111-111111111111','environment','/ɪnˈvaɪrənmənt/','noun','The natural world, or the conditions in which someone or something lives.','B1','medium','seed','published')
on conflict(id) do nothing;
insert into public.vocabulary_translations(id,vocabulary_id,language_id,translation) values
('a1000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000001','22222222-2222-2222-2222-222222222222','học'),
('a1000000-0000-4000-8000-000000000002','a0000000-0000-4000-8000-000000000002','22222222-2222-2222-2222-222222222222','cải thiện'),
('a1000000-0000-4000-8000-000000000003','a0000000-0000-4000-8000-000000000003','22222222-2222-2222-2222-222222222222','cơ hội'),
('a1000000-0000-4000-8000-000000000004','a0000000-0000-4000-8000-000000000004','22222222-2222-2222-2222-222222222222','đạt được'),
('a1000000-0000-4000-8000-000000000005','a0000000-0000-4000-8000-000000000005','22222222-2222-2222-2222-222222222222','môi trường') on conflict(id) do nothing;
insert into public.vocabulary_examples(id,vocabulary_id,sentence,translation) values
('a2000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000001','I learn new words every day.','Tôi học từ mới mỗi ngày.'),
('a2000000-0000-4000-8000-000000000002','a0000000-0000-4000-8000-000000000002','Reading can improve your vocabulary.','Đọc sách có thể cải thiện vốn từ vựng của bạn.'),
('a2000000-0000-4000-8000-000000000003','a0000000-0000-4000-8000-000000000003','This course is an opportunity to practise English.','Khóa học này là cơ hội để luyện tập tiếng Anh.'),
('a2000000-0000-4000-8000-000000000004','a0000000-0000-4000-8000-000000000004','She worked hard to achieve her goal.','Cô ấy đã nỗ lực để đạt được mục tiêu.'),
('a2000000-0000-4000-8000-000000000005','a0000000-0000-4000-8000-000000000005','We can all help protect the environment.','Tất cả chúng ta đều có thể góp phần bảo vệ môi trường.') on conflict(id) do nothing;
