
CREATE TABLE public.custom_tests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    test_type TEXT NOT NULL DEFAULT 'custom',
    category TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE public.custom_test_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    test_id UUID NOT NULL REFERENCES public.custom_tests(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    question_image_url TEXT,
    options JSONB NOT NULL DEFAULT '[]',
    correct_answer INTEGER NOT NULL DEFAULT 0,
    explanation TEXT,
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.custom_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_test_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active custom tests"
ON public.custom_tests
FOR SELECT
USING (is_active = true);

CREATE POLICY "Admins can manage custom tests"
ON public.custom_tests
FOR ALL
USING (public.is_admin());

CREATE POLICY "Anyone can view questions of active tests"
ON public.custom_test_questions
FOR SELECT
USING (EXISTS (
    SELECT 1 FROM public.custom_tests 
    WHERE id = custom_test_questions.test_id AND is_active = true
));

CREATE POLICY "Admins can manage custom test questions"
ON public.custom_test_questions
FOR ALL
USING (public.is_admin());

CREATE TRIGGER update_custom_tests_updated_at
BEFORE UPDATE ON public.custom_tests
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

CREATE INDEX idx_custom_test_questions_test_id ON public.custom_test_questions(test_id);
CREATE INDEX idx_custom_test_questions_order ON public.custom_test_questions(test_id, order_index);
