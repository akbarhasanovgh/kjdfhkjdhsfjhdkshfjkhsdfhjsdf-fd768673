
ALTER TABLE public.avatar_options ADD COLUMN IF NOT EXISTS object_position text NOT NULL DEFAULT 'center';

INSERT INTO public.avatar_options (name, image_url, category, required_tier, order_index, object_position) VALUES
('Monet — Yapon ko''prigi', '/avatars/monet-bridge.png', 'art', 'free', 100, '50% 55%'),
('Van Gogh — Bodom guli', '/avatars/van-gogh-almond.png', 'art', 'free', 101, '50% 50%'),
('Picasso — Guernica', '/avatars/picasso-guernica.png', 'art', 'free', 102, '50% 30%'),
('Magritte — Inson o''g''li', '/avatars/magritte-son-of-man.png', 'art', 'free', 103, '50% 25%'),
('Feynman', '/avatars/feynman.png', 'science', 'free', 104, '50% 35%'),
('Oppenheimer', '/avatars/oppenheimer.png', 'science', 'free', 105, '60% 30%'),
('Feynman — doska oldida', '/avatars/feynman-walking.png', 'science', 'free', 106, '50% 25%'),
('Einstein', '/avatars/einstein.png', 'science', 'free', 107, '50% 22%'),
('Dalí', '/avatars/dali.png', 'art', 'free', 108, '50% 40%'),
('Newton', '/avatars/newton.png', 'science', 'free', 109, '50% 38%');
