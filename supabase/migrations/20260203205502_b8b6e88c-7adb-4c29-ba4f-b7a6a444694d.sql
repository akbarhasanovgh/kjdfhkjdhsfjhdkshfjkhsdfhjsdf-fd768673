-- Create table for platform text overrides organized by page
CREATE TABLE public.platform_texts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  page TEXT NOT NULL,
  text_key TEXT NOT NULL,
  default_text TEXT NOT NULL,
  custom_text TEXT,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(page, text_key)
);

-- Enable Row Level Security
ALTER TABLE public.platform_texts ENABLE ROW LEVEL SECURITY;

-- Anyone can read texts (needed for the app to display them)
CREATE POLICY "Anyone can view platform texts"
ON public.platform_texts
FOR SELECT
USING (true);

-- Only admins can insert texts
CREATE POLICY "Admins can insert platform texts"
ON public.platform_texts
FOR INSERT
WITH CHECK (public.is_admin());

-- Only admins can update texts
CREATE POLICY "Admins can update platform texts"
ON public.platform_texts
FOR UPDATE
USING (public.is_admin());

-- Only admins can delete texts
CREATE POLICY "Admins can delete platform texts"
ON public.platform_texts
FOR DELETE
USING (public.is_admin());

-- Create trigger for updated_at
CREATE TRIGGER update_platform_texts_updated_at
BEFORE UPDATE ON public.platform_texts
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

-- Insert default texts organized by page
INSERT INTO public.platform_texts (page, text_key, default_text, description) VALUES
-- Dashboard
('dashboard', 'welcome', 'Welcome back', 'Dashboard welcome greeting'),
('dashboard', 'subtitle', 'Your journey to the perfect university starts here', 'Dashboard subtitle'),
('dashboard', 'subscription', 'Subscription', 'Subscription card title'),
('dashboard', 'ai_coach', 'AI Coach', 'AI coach feature name'),
('dashboard', 'notes', 'Notes', 'Notes feature name'),
('dashboard', 'ec_analysis', 'EC Analysis', 'Extracurricular analysis feature name'),
('dashboard', 'code_compiler', 'Code Compiler', 'Code compiler feature name'),
('dashboard', 'unlocked', 'Unlocked', 'Feature unlocked status'),
('dashboard', 'locked', 'Locked', 'Feature locked status'),
('dashboard', 'upgrade_plan', 'Upgrade Plan', 'Upgrade button text'),
('dashboard', 'learning_progress', 'Learning Progress', 'Learning progress card title'),
('dashboard', 'videos', 'Videos', 'Videos stat label'),
('dashboard', 'time', 'Time', 'Time stat label'),
('dashboard', 'in_progress', 'In Progress', 'Courses in progress label'),
('dashboard', 'complete_profile', 'Complete Your Profile', 'Complete profile CTA title'),
('dashboard', 'complete_profile_desc', 'Add your information to get personalized recommendations.', 'Complete profile description'),

-- Pricing
('pricing', 'title', 'Plans', 'Pricing page title'),
('pricing', 'subtitle', 'Choose the perfect plan for your university journey', 'Pricing page subtitle'),
('pricing', 'free_plan', 'Free', 'Free plan name'),
('pricing', 'premium_plan', 'Premium', 'Premium plan name'),
('pricing', 'elite_plan', 'Elite', 'Elite plan name'),
('pricing', 'free_price', '$0', 'Free plan price'),
('pricing', 'premium_price', '$9/month', 'Premium plan price'),
('pricing', 'elite_price', '$19/month', 'Elite plan price'),
('pricing', 'get_started', 'Get Started', 'CTA button for free plan'),
('pricing', 'subscribe', 'Subscribe via Telegram', 'Subscribe button text'),
('pricing', 'current_plan', 'Current Plan', 'Current plan badge'),

-- Profile
('profile', 'title', 'Profile', 'Profile page title'),
('profile', 'subtitle', 'Manage your account and preferences', 'Profile page subtitle'),
('profile', 'full_name', 'Full Name', 'Full name field label'),
('profile', 'email', 'Email', 'Email field label'),
('profile', 'country', 'Your Country', 'Country field label'),
('profile', 'grade', 'Current Grade', 'Grade field label'),
('profile', 'field_of_study', 'Field of Interest', 'Field of study label'),
('profile', 'target_countries', 'Target Countries', 'Target countries label'),
('profile', 'test_scores', 'Test Scores', 'Test scores section title'),
('profile', 'sat_score', 'SAT Score', 'SAT score label'),
('profile', 'ielts_score', 'IELTS Score', 'IELTS score label'),
('profile', 'toefl_score', 'TOEFL Score', 'TOEFL score label'),
('profile', 'save_changes', 'Save Changes', 'Save button text'),
('profile', 'saving', 'Saving...', 'Saving state text'),

-- Auth
('auth', 'sign_in', 'Sign In', 'Sign in button/title'),
('auth', 'sign_up', 'Sign Up', 'Sign up button/title'),
('auth', 'email_label', 'Email', 'Email input label'),
('auth', 'password_label', 'Password', 'Password input label'),
('auth', 'forgot_password', 'Forgot password?', 'Forgot password link'),
('auth', 'no_account', 'Don''t have an account?', 'No account text'),
('auth', 'have_account', 'Already have an account?', 'Have account text'),

-- Navigation
('nav', 'dashboard', 'Dashboard', 'Dashboard nav item'),
('nav', 'advisor', 'AI Coach', 'AI Coach nav item'),
('nav', 'universities', 'Universities', 'Universities nav item'),
('nav', 'scholarships', 'Scholarships', 'Scholarships nav item'),
('nav', 'majors', 'Majors', 'Majors nav item'),
('nav', 'learn', 'Learn', 'Learn nav item'),
('nav', 'tests', 'Tests', 'Tests nav item'),
('nav', 'productivity', 'Productivity', 'Productivity nav item'),
('nav', 'notebook', 'Notebook', 'Notebook nav item'),
('nav', 'extracurriculars', 'Extracurriculars', 'Extracurriculars nav item'),
('nav', 'books', 'Books', 'Books nav item'),
('nav', 'blog', 'Blog', 'Blog nav item'),
('nav', 'pricing', 'Pricing', 'Pricing nav item'),

-- Learn page
('learn', 'title', 'Study Hub', 'Learn page title'),
('learn', 'courses_tab', 'Courses', 'Courses tab'),
('learn', 'podcasts_tab', 'Podcasts', 'Podcasts tab'),
('learn', 'videos_tab', 'Videos', 'Videos tab'),
('learn', 'search_placeholder', 'Search courses...', 'Search input placeholder'),
('learn', 'no_courses', 'No courses found', 'Empty state message'),

-- Mock Tests
('tests', 'title', 'Tests', 'Tests page title'),
('tests', 'subtitle', 'Practice tests to boost your scores', 'Tests page subtitle'),
('tests', 'start_test', 'Start Test', 'Start test button'),
('tests', 'questions', 'questions', 'Questions count label'),

-- Universities
('universities', 'title', 'Universities', 'Universities page title'),
('universities', 'search_placeholder', 'Search universities...', 'Search placeholder'),
('universities', 'filter_country', 'Filter by country', 'Country filter label'),
('universities', 'ranking', 'Ranking', 'Ranking label'),
('universities', 'acceptance_rate', 'Acceptance Rate', 'Acceptance rate label'),
('universities', 'tuition', 'Tuition', 'Tuition label'),

-- Scholarships
('scholarships', 'title', 'Scholarships', 'Scholarships page title'),
('scholarships', 'deadline', 'Deadline', 'Deadline label'),
('scholarships', 'amount', 'Amount', 'Amount label'),
('scholarships', 'apply', 'Apply', 'Apply button'),
('scholarships', 'save', 'Save', 'Save button'),

-- Common
('common', 'loading', 'Loading...', 'Loading state text'),
('common', 'error', 'Something went wrong', 'Error message'),
('common', 'try_again', 'Try Again', 'Try again button'),
('common', 'cancel', 'Cancel', 'Cancel button'),
('common', 'save', 'Save', 'Save button'),
('common', 'delete', 'Delete', 'Delete button'),
('common', 'edit', 'Edit', 'Edit button'),
('common', 'search', 'Search', 'Search button/label'),
('common', 'back', 'Back', 'Back button'),
('common', 'next', 'Next', 'Next button'),
('common', 'previous', 'Previous', 'Previous button'),
('common', 'view_all', 'View All', 'View all link'),
('common', 'no_results', 'No results found', 'Empty state message');
