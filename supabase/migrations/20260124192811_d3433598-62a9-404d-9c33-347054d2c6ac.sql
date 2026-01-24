-- Create table to store mock test results
CREATE TABLE public.mock_test_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  test_type TEXT NOT NULL CHECK (test_type IN ('sat', 'toefl', 'ielts')),
  section TEXT,
  score INTEGER NOT NULL,
  max_score INTEGER NOT NULL,
  correct_answers INTEGER NOT NULL,
  total_questions INTEGER NOT NULL,
  time_taken_seconds INTEGER,
  answers JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.mock_test_results ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own test results" 
ON public.mock_test_results 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own test results" 
ON public.mock_test_results 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own test results" 
ON public.mock_test_results 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create index for faster queries
CREATE INDEX idx_mock_test_results_user_id ON public.mock_test_results(user_id);
CREATE INDEX idx_mock_test_results_test_type ON public.mock_test_results(test_type);