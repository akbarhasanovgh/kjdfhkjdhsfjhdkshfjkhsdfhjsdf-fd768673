
-- Delete unused AP subcategories (no courses for these)
DELETE FROM prep_categories WHERE exam_type = 'ap' AND parent_id IS NOT NULL AND name IN ('AP Calculus', 'AP Physics', 'AP Biology', 'AP Computer Science', 'AP English');

-- Update Chemistry order
UPDATE prep_categories SET order_index = 3 WHERE exam_type = 'ap' AND name = 'AP Chemistry';

-- Insert new sections matching actual courses
INSERT INTO prep_categories (exam_type, name, slug, parent_id, order_index, description)
VALUES 
  ('ap', 'AP Human Geography', 'ap-human-geography', 'a51faf39-ad6e-429a-9b1d-2e7467ac6f8c', 1, 'AP Human Geography kurslar va materiallar'),
  ('ap', 'AP World History', 'ap-world-history', 'a51faf39-ad6e-429a-9b1d-2e7467ac6f8c', 2, 'AP World History kurslar va materiallar'),
  ('ap', 'AP Macroeconomics', 'ap-macroeconomics', 'a51faf39-ad6e-429a-9b1d-2e7467ac6f8c', 4, 'AP Macroeconomics kurslar va materiallar'),
  ('ap', 'AP Microeconomics', 'ap-microeconomics', 'a51faf39-ad6e-429a-9b1d-2e7467ac6f8c', 5, 'AP Microeconomics kurslar va materiallar'),
  ('ap', 'AP Statistics', 'ap-statistics', 'a51faf39-ad6e-429a-9b1d-2e7467ac6f8c', 6, 'AP Statistics kurslar va materiallar');
