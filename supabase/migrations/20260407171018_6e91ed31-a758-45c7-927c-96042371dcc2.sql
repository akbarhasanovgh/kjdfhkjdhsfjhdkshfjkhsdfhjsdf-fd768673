
DELETE FROM prep_lessons WHERE category_id IN (
  SELECT id FROM prep_categories WHERE exam_type = 'ielts'
);
