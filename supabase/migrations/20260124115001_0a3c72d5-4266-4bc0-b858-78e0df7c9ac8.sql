-- Create profiles table for user data
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  avatar_url TEXT,
  country TEXT,
  grade TEXT,
  age INTEGER,
  field_of_study TEXT,
  target_countries TEXT[] DEFAULT '{}',
  sat_score INTEGER,
  ielts_score DECIMAL(2,1),
  toefl_score INTEGER,
  has_tests BOOLEAN DEFAULT false,
  extracurriculars TEXT[] DEFAULT '{}',
  onboarding_completed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Policies for profiles
CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own profile"
ON public.profiles FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = user_id);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger for profiles
CREATE TRIGGER on_profiles_updated
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name'),
    NEW.raw_user_meta_data ->> 'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger to create profile on signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Universities mock data table
CREATE TABLE public.universities (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT NOT NULL,
  city TEXT,
  ranking INTEGER,
  logo_url TEXT,
  sat_min INTEGER,
  sat_max INTEGER,
  ielts_min DECIMAL(2,1),
  toefl_min INTEGER,
  acceptance_rate DECIMAL(5,2),
  tuition_usd INTEGER,
  popular_fields TEXT[] DEFAULT '{}',
  website TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS for universities (public read)
ALTER TABLE public.universities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view universities"
ON public.universities FOR SELECT
USING (true);

-- Insert mock universities data
INSERT INTO public.universities (name, country, city, ranking, sat_min, sat_max, ielts_min, toefl_min, acceptance_rate, tuition_usd, popular_fields, website) VALUES
('Massachusetts Institute of Technology', 'USA', 'Cambridge', 1, 1510, 1580, 7.0, 100, 3.96, 57590, ARRAY['Computer Science', 'Engineering', 'Physics'], 'https://mit.edu'),
('Stanford University', 'USA', 'Stanford', 2, 1500, 1570, 7.0, 100, 3.68, 56169, ARRAY['Computer Science', 'Business', 'Engineering'], 'https://stanford.edu'),
('Harvard University', 'USA', 'Cambridge', 3, 1490, 1580, 7.0, 100, 3.19, 54269, ARRAY['Law', 'Medicine', 'Business'], 'https://harvard.edu'),
('University of Oxford', 'UK', 'Oxford', 4, 1470, 1550, 7.0, 100, 17.5, 39000, ARRAY['Philosophy', 'Medicine', 'Law'], 'https://ox.ac.uk'),
('University of Cambridge', 'UK', 'Cambridge', 5, 1470, 1550, 7.5, 110, 21.0, 38000, ARRAY['Mathematics', 'Natural Sciences', 'Engineering'], 'https://cam.ac.uk'),
('ETH Zurich', 'Switzerland', 'Zurich', 6, 1400, 1500, 6.5, 95, 27.0, 1500, ARRAY['Engineering', 'Computer Science', 'Physics'], 'https://ethz.ch'),
('University of Toronto', 'Canada', 'Toronto', 18, 1350, 1450, 6.5, 89, 43.0, 45900, ARRAY['Business', 'Engineering', 'Medicine'], 'https://utoronto.ca'),
('National University of Singapore', 'Singapore', 'Singapore', 11, 1400, 1500, 6.5, 92, 25.0, 17550, ARRAY['Business', 'Computing', 'Engineering'], 'https://nus.edu.sg'),
('University of Melbourne', 'Australia', 'Melbourne', 14, 1300, 1400, 6.5, 79, 70.0, 35000, ARRAY['Medicine', 'Law', 'Business'], 'https://unimelb.edu.au'),
('Technical University of Munich', 'Germany', 'Munich', 30, 1350, 1450, 6.0, 88, 8.0, 300, ARRAY['Engineering', 'Computer Science', 'Physics'], 'https://tum.de');