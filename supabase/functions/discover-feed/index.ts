// discover-feed
// ─────────────────────────────────────────────────────────────────────────────
// Pinterest-style "Explore Ideas" feed for the Memlar page.
// Fetches full Wikipedia article (HTML) and returns STRUCTURED sections
// (headings, paragraphs, inline images) so the client can render a
// Medium-style reader with formatted text + inline pictures.
// Safe for ages 14–17 (strict denylist).
// ─────────────────────────────────────────────────────────────────────────────

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const UA = "EduPath/1.0 (https://edupath.uz; educational discover feed)";

// ─── Safety: keyword denylist ───────────────────────────────────────────────
const UNSAFE_PATTERNS = [
  /\bnud(e|ity|es)\b/i, /\bnaked\b/i, /\bsex(ual|ually|y)?\b/i,
  /\berotic\w*/i, /\bporn\w*/i, /\bbrothel\b/i, /\bprostitut\w*/i,
  /\bsemen\b/i, /\bgenital\w*/i, /\bvagina\w*/i, /\bpenis\w*/i,
  /\borgasm\w*/i, /\bfetish\w*/i, /\bmasturbat\w*/i, /\baphrodisiac\b/i,
  /\bmistress\b/i, /\binfidelit\w*/i, /\bharem\b/i,
  /\bonlyfans\b/i, /\bsex tape\b/i, /\bsexual assault\b/i, /\brape\b/i,
  /\bgore\b/i, /\bdismember\w*/i, /\bbeheading\b/i, /\bmutilat\w*/i,
  /\btorture\b/i, /\bsuicid\w*/i, /\bself.harm\b/i,
  /\bcocaine\b/i, /\bheroin\b/i, /\bmethamphetamine\b/i, /\boverdose\b/i,
];

function isSafeText(s: string): boolean {
  if (!s) return true;
  return !UNSAFE_PATTERNS.some((re) => re.test(s));
}

// ─── Curated topic pool: 500+ safe, age-appropriate ideas-first topics ──────
const TOPIC_POOL: Array<{ title: string; tags: string[]; lang?: "en" | "uz" }> = [
  // 🧪 Science & space
  { title: "Black hole", tags: ["#science", "#space"] },
  { title: "Quantum mechanics", tags: ["#science", "#physics"] },
  { title: "Theory of relativity", tags: ["#science", "#physics"] },
  { title: "DNA", tags: ["#science", "#biology"] },
  { title: "CRISPR", tags: ["#science", "#biotech"] },
  { title: "Photosynthesis", tags: ["#science", "#biology"] },
  { title: "Evolution", tags: ["#science", "#biology"] },
  { title: "Big Bang", tags: ["#science", "#space"] },
  { title: "Solar System", tags: ["#science", "#space"] },
  { title: "Mars", tags: ["#space"] }, { title: "Jupiter", tags: ["#space"] },
  { title: "Saturn", tags: ["#space"] }, { title: "Neptune", tags: ["#space"] },
  { title: "Uranus", tags: ["#space"] }, { title: "Mercury (planet)", tags: ["#space"] },
  { title: "Venus", tags: ["#space"] }, { title: "Pluto", tags: ["#space"] },
  { title: "Moon", tags: ["#space"] }, { title: "Sun", tags: ["#space"] },
  { title: "Milky Way", tags: ["#space"] }, { title: "Andromeda Galaxy", tags: ["#space"] },
  { title: "Neutron star", tags: ["#science", "#space"] },
  { title: "Dark matter", tags: ["#science", "#space"] },
  { title: "Dark energy", tags: ["#science", "#space"] },
  { title: "Supernova", tags: ["#science", "#space"] },
  { title: "Comet", tags: ["#space"] }, { title: "Asteroid", tags: ["#space"] },
  { title: "Aurora (astronomy)", tags: ["#nature", "#science"] },
  { title: "Periodic table", tags: ["#science", "#chemistry"] },
  { title: "Atom", tags: ["#science", "#chemistry"] },
  { title: "Molecule", tags: ["#science", "#chemistry"] },
  { title: "Chemical element", tags: ["#science", "#chemistry"] },
  { title: "Hydrogen", tags: ["#chemistry"] }, { title: "Oxygen", tags: ["#chemistry"] },
  { title: "Carbon", tags: ["#chemistry"] }, { title: "Gold", tags: ["#chemistry"] },
  { title: "Iron", tags: ["#chemistry"] }, { title: "Diamond", tags: ["#chemistry", "#nature"] },
  { title: "Electricity", tags: ["#science", "#physics"] },
  { title: "Magnetism", tags: ["#science", "#physics"] },
  { title: "Gravity", tags: ["#science", "#physics"] },
  { title: "Light", tags: ["#science", "#physics"] },
  { title: "Sound", tags: ["#science", "#physics"] },
  { title: "Heat", tags: ["#science", "#physics"] },
  { title: "Energy", tags: ["#science", "#physics"] },
  { title: "Wave", tags: ["#science", "#physics"] },
  { title: "Laser", tags: ["#science", "#tech"] },
  { title: "Fiber-optic communication", tags: ["#science", "#tech"] },
  { title: "Ecosystem", tags: ["#science", "#nature"] },
  { title: "Coral reef", tags: ["#nature"] }, { title: "Amazon rainforest", tags: ["#nature"] },
  { title: "Antarctica", tags: ["#nature", "#geography"] },
  { title: "Arctic", tags: ["#nature", "#geography"] },
  { title: "Volcano", tags: ["#nature", "#science"] },
  { title: "Earthquake", tags: ["#nature", "#science"] },
  { title: "Tsunami", tags: ["#nature", "#science"] },
  { title: "Hurricane", tags: ["#nature", "#science"] },
  { title: "Tornado", tags: ["#nature", "#science"] },
  { title: "Climate change", tags: ["#science", "#nature"] },
  { title: "Renewable energy", tags: ["#science", "#tech"] },
  { title: "Solar power", tags: ["#science", "#tech"] },
  { title: "Wind power", tags: ["#science", "#tech"] },
  { title: "Nuclear fusion", tags: ["#science", "#physics"] },
  { title: "Nuclear fission", tags: ["#science", "#physics"] },
  { title: "Plate tectonics", tags: ["#science", "#nature"] },
  { title: "Water cycle", tags: ["#science", "#nature"] },
  { title: "Carbon cycle", tags: ["#science", "#nature"] },
  { title: "Greenhouse effect", tags: ["#science", "#nature"] },
  { title: "Ozone layer", tags: ["#science", "#nature"] },
  { title: "Atmosphere of Earth", tags: ["#science", "#nature"] },
  { title: "Ocean", tags: ["#nature"] }, { title: "Mariana Trench", tags: ["#nature"] },
  { title: "Mount Everest", tags: ["#nature", "#geography"] },
  { title: "Mount Fuji", tags: ["#nature", "#geography"] },
  { title: "Grand Canyon", tags: ["#nature", "#geography"] },
  { title: "Niagara Falls", tags: ["#nature"] },
  { title: "Cave", tags: ["#nature"] }, { title: "Glacier", tags: ["#nature"] },
  { title: "Desert", tags: ["#nature"] }, { title: "Rainforest", tags: ["#nature"] },
  { title: "Tundra", tags: ["#nature"] }, { title: "Savanna", tags: ["#nature"] },

  // 💻 Tech & ideas
  { title: "Artificial intelligence", tags: ["#tech", "#ai"] },
  { title: "Machine learning", tags: ["#tech", "#ai"] },
  { title: "Neural network", tags: ["#tech", "#ai"] },
  { title: "Deep learning", tags: ["#tech", "#ai"] },
  { title: "Natural language processing", tags: ["#tech", "#ai"] },
  { title: "Computer vision", tags: ["#tech", "#ai"] },
  { title: "Internet", tags: ["#tech"] }, { title: "World Wide Web", tags: ["#tech"] },
  { title: "Cryptography", tags: ["#tech", "#math"] },
  { title: "Blockchain", tags: ["#tech"] }, { title: "Robotics", tags: ["#tech", "#science"] },
  { title: "Computer", tags: ["#tech"] }, { title: "Algorithm", tags: ["#tech", "#math"] },
  { title: "Quantum computing", tags: ["#tech", "#science"] },
  { title: "Space exploration", tags: ["#science", "#space"] },
  { title: "International Space Station", tags: ["#space", "#tech"] },
  { title: "Hubble Space Telescope", tags: ["#space", "#science"] },
  { title: "James Webb Space Telescope", tags: ["#space", "#science"] },
  { title: "Voyager program", tags: ["#space", "#tech"] },
  { title: "Apollo program", tags: ["#space", "#history"] },
  { title: "Apollo 11", tags: ["#space", "#history"] },
  { title: "Mars rover", tags: ["#space", "#tech"] },
  { title: "SpaceX", tags: ["#tech", "#space"] },
  { title: "3D printing", tags: ["#tech"] }, { title: "Virtual reality", tags: ["#tech"] },
  { title: "Augmented reality", tags: ["#tech"] },
  { title: "Self-driving car", tags: ["#tech", "#ai"] },
  { title: "Electric car", tags: ["#tech"] },
  { title: "Smartphone", tags: ["#tech"] },
  { title: "Operating system", tags: ["#tech"] },
  { title: "Linux", tags: ["#tech"] }, { title: "Open-source software", tags: ["#tech"] },
  { title: "Programming language", tags: ["#tech"] },
  { title: "Python (programming language)", tags: ["#tech"] },
  { title: "JavaScript", tags: ["#tech"] },
  { title: "History of computing", tags: ["#tech", "#history"] },
  { title: "Moore's law", tags: ["#tech", "#science"] },
  { title: "Turing test", tags: ["#tech", "#ai"] },
  { title: "Search engine", tags: ["#tech"] },
  { title: "Social media", tags: ["#tech", "#culture"] },
  { title: "Wikipedia", tags: ["#tech", "#culture"] },
  { title: "GPS", tags: ["#tech"] }, { title: "Bluetooth", tags: ["#tech"] },
  { title: "Wi-Fi", tags: ["#tech"] }, { title: "Cybersecurity", tags: ["#tech"] },
  { title: "Cloud computing", tags: ["#tech"] },
  { title: "Big data", tags: ["#tech"] }, { title: "Data science", tags: ["#tech", "#math"] },

  // 🏛️ History & civilizations
  { title: "Renaissance", tags: ["#history", "#art"] },
  { title: "Industrial Revolution", tags: ["#history"] },
  { title: "Scientific Revolution", tags: ["#history", "#science"] },
  { title: "Age of Enlightenment", tags: ["#history", "#philosophy"] },
  { title: "Age of Discovery", tags: ["#history"] },
  { title: "Silk Road", tags: ["#history", "#uzbek"] },
  { title: "Samarkand", tags: ["#uzbek", "#history"] },
  { title: "Bukhara", tags: ["#uzbek", "#history"] },
  { title: "Khiva", tags: ["#uzbek", "#history"] },
  { title: "Tashkent", tags: ["#uzbek", "#history"] },
  { title: "Registan", tags: ["#uzbek", "#history", "#art"] },
  { title: "Shah-i-Zinda", tags: ["#uzbek", "#art", "#history"] },
  { title: "Bibi-Khanym Mosque", tags: ["#uzbek", "#art", "#history"] },
  { title: "Timurid Empire", tags: ["#history", "#uzbek"] },
  { title: "Ulugh Beg", tags: ["#history", "#uzbek", "#science"] },
  { title: "Avicenna", tags: ["#history", "#science", "#philosophy"] },
  { title: "Al-Khwarizmi", tags: ["#history", "#math", "#science"] },
  { title: "Al-Biruni", tags: ["#history", "#science"] },
  { title: "Al-Farabi", tags: ["#history", "#philosophy"] },
  { title: "Mahmud al-Kashgari", tags: ["#history", "#literature"] },
  { title: "Alisher Navoi", tags: ["#literature", "#uzbek"] },
  { title: "Babur", tags: ["#history", "#uzbek"] },
  { title: "Amir Timur", tags: ["#history", "#uzbek"] },
  { title: "Ancient Egypt", tags: ["#history"] },
  { title: "Ancient Greece", tags: ["#history"] },
  { title: "Ancient Rome", tags: ["#history"] },
  { title: "Roman Empire", tags: ["#history"] },
  { title: "Byzantine Empire", tags: ["#history"] },
  { title: "Mongol Empire", tags: ["#history"] },
  { title: "Genghis Khan", tags: ["#history"] },
  { title: "Ottoman Empire", tags: ["#history"] },
  { title: "Persian Empire", tags: ["#history"] },
  { title: "Achaemenid Empire", tags: ["#history"] },
  { title: "Han dynasty", tags: ["#history"] },
  { title: "Tang dynasty", tags: ["#history"] },
  { title: "Ming dynasty", tags: ["#history"] },
  { title: "Maya civilization", tags: ["#history"] },
  { title: "Aztecs", tags: ["#history"] },
  { title: "Inca Empire", tags: ["#history"] },
  { title: "Vikings", tags: ["#history"] },
  { title: "Mesopotamia", tags: ["#history"] },
  { title: "Sumer", tags: ["#history"] }, { title: "Babylon", tags: ["#history"] },
  { title: "Indus Valley civilisation", tags: ["#history"] },
  { title: "Library of Alexandria", tags: ["#history"] },
  { title: "House of Wisdom", tags: ["#history", "#science"] },
  { title: "Great Wall of China", tags: ["#history"] },
  { title: "Pyramids of Giza", tags: ["#history"] },
  { title: "Sphinx", tags: ["#history"] },
  { title: "Stonehenge", tags: ["#history"] },
  { title: "Machu Picchu", tags: ["#history"] },
  { title: "Petra", tags: ["#history"] },
  { title: "Angkor Wat", tags: ["#history"] },
  { title: "Pompeii", tags: ["#history"] },
  { title: "Colosseum", tags: ["#history"] },
  { title: "Pantheon, Rome", tags: ["#history", "#art"] },
  { title: "Acropolis of Athens", tags: ["#history"] },
  { title: "Taj Mahal", tags: ["#history", "#art"] },
  { title: "Hagia Sophia", tags: ["#history", "#art"] },
  { title: "Eiffel Tower", tags: ["#history"] },
  { title: "Statue of Liberty", tags: ["#history"] },
  { title: "Printing press", tags: ["#history", "#tech"] },
  { title: "Gutenberg Bible", tags: ["#history"] },
  { title: "Compass", tags: ["#history", "#tech"] },
  { title: "Magna Carta", tags: ["#history"] },
  { title: "French Revolution", tags: ["#history"] },
  { title: "Apollo program", tags: ["#history", "#space"] },
  { title: "Cold War", tags: ["#history"] },
  { title: "Space Race", tags: ["#history", "#space"] },

  // 🎨 Art (movements + works)
  { title: "Impressionism", tags: ["#art"] }, { title: "Cubism", tags: ["#art"] },
  { title: "Surrealism", tags: ["#art"] },
  { title: "Renaissance art", tags: ["#art", "#history"] },
  { title: "Baroque", tags: ["#art", "#history"] },
  { title: "Romanticism", tags: ["#art", "#history"] },
  { title: "Realism (arts)", tags: ["#art"] },
  { title: "Pop art", tags: ["#art"] }, { title: "Abstract art", tags: ["#art"] },
  { title: "Expressionism", tags: ["#art"] },
  { title: "Art Deco", tags: ["#art"] }, { title: "Art Nouveau", tags: ["#art"] },
  { title: "The Starry Night", tags: ["#art"] },
  { title: "The Persistence of Memory", tags: ["#art"] },
  { title: "Mona Lisa", tags: ["#art"] },
  { title: "The Last Supper (Leonardo)", tags: ["#art"] },
  { title: "Sistine Chapel ceiling", tags: ["#art", "#history"] },
  { title: "The Great Wave off Kanagawa", tags: ["#art"] },
  { title: "Guernica (Picasso)", tags: ["#art", "#history"] },
  { title: "Sunflowers (Van Gogh series)", tags: ["#art"] },
  { title: "Origami", tags: ["#art", "#culture"] },
  { title: "Calligraphy", tags: ["#art"] }, { title: "Architecture", tags: ["#art"] },
  { title: "Gothic architecture", tags: ["#art", "#history"] },
  { title: "Islamic architecture", tags: ["#art", "#history"] },
  { title: "Bauhaus", tags: ["#art", "#design"] },
  { title: "Minimalism", tags: ["#art", "#design"] },
  { title: "Photography", tags: ["#art", "#tech"] },
  { title: "Cinema", tags: ["#art", "#culture"] },
  { title: "Animation", tags: ["#art", "#culture"] },
  { title: "Studio Ghibli", tags: ["#art", "#culture"] },
  { title: "Pixar", tags: ["#art", "#tech"] },

  // 📚 Philosophy & literature
  { title: "Stoicism", tags: ["#philosophy"] },
  { title: "Existentialism", tags: ["#philosophy"] },
  { title: "Empiricism", tags: ["#philosophy"] },
  { title: "Rationalism", tags: ["#philosophy"] },
  { title: "Socratic method", tags: ["#philosophy"] },
  { title: "Allegory of the cave", tags: ["#philosophy"] },
  { title: "Plato", tags: ["#philosophy"] }, { title: "Aristotle", tags: ["#philosophy"] },
  { title: "Socrates", tags: ["#philosophy"] },
  { title: "Confucius", tags: ["#philosophy"] }, { title: "Lao Tzu", tags: ["#philosophy"] },
  { title: "Immanuel Kant", tags: ["#philosophy"] },
  { title: "René Descartes", tags: ["#philosophy"] },
  { title: "Marcus Aurelius", tags: ["#philosophy", "#history"] },
  { title: "Epictetus", tags: ["#philosophy"] },
  { title: "Seneca the Younger", tags: ["#philosophy"] },
  { title: "Friedrich Nietzsche", tags: ["#philosophy"] },
  { title: "William Shakespeare", tags: ["#literature"] },
  { title: "Hamlet", tags: ["#literature"] }, { title: "Macbeth", tags: ["#literature"] },
  { title: "Don Quixote", tags: ["#literature"] },
  { title: "The Odyssey", tags: ["#literature", "#history"] },
  { title: "The Iliad", tags: ["#literature", "#history"] },
  { title: "One Thousand and One Nights", tags: ["#literature"] },
  { title: "Haiku", tags: ["#literature", "#culture"] },
  { title: "Sonnet", tags: ["#literature"] },
  { title: "Pride and Prejudice", tags: ["#literature"] },
  { title: "To Kill a Mockingbird", tags: ["#literature"] },
  { title: "1984 (novel)", tags: ["#literature"] },
  { title: "Brave New World", tags: ["#literature"] },
  { title: "The Little Prince", tags: ["#literature"] },
  { title: "The Lord of the Rings", tags: ["#literature"] },
  { title: "Harry Potter", tags: ["#literature", "#culture"] },
  { title: "Sherlock Holmes", tags: ["#literature"] },

  // 🧠 Scientists & inventors
  { title: "Albert Einstein", tags: ["#science", "#physics"] },
  { title: "Isaac Newton", tags: ["#science", "#physics"] },
  { title: "Marie Curie", tags: ["#science"] },
  { title: "Stephen Hawking", tags: ["#science"] },
  { title: "Nikola Tesla", tags: ["#science", "#tech"] },
  { title: "Thomas Edison", tags: ["#science", "#tech"] },
  { title: "Charles Darwin", tags: ["#science"] },
  { title: "Ada Lovelace", tags: ["#tech", "#science"] },
  { title: "Alan Turing", tags: ["#tech", "#math"] },
  { title: "Leonardo da Vinci", tags: ["#art", "#science"] },
  { title: "Galileo Galilei", tags: ["#science"] },
  { title: "Johannes Kepler", tags: ["#science", "#space"] },
  { title: "Carl Sagan", tags: ["#science", "#space"] },
  { title: "Richard Feynman", tags: ["#science", "#physics"] },
  { title: "Hypatia", tags: ["#history", "#science"] },
  { title: "Katherine Johnson", tags: ["#science", "#space"] },
  { title: "Grace Hopper", tags: ["#tech"] },
  { title: "Niels Bohr", tags: ["#science", "#physics"] },
  { title: "Werner Heisenberg", tags: ["#science", "#physics"] },
  { title: "Erwin Schrödinger", tags: ["#science", "#physics"] },
  { title: "Max Planck", tags: ["#science", "#physics"] },
  { title: "Michael Faraday", tags: ["#science", "#physics"] },
  { title: "James Clerk Maxwell", tags: ["#science", "#physics"] },
  { title: "Louis Pasteur", tags: ["#science", "#biology"] },
  { title: "Gregor Mendel", tags: ["#science", "#biology"] },
  { title: "Jane Goodall", tags: ["#science", "#nature"] },
  { title: "David Attenborough", tags: ["#science", "#nature"] },
  { title: "Tim Berners-Lee", tags: ["#tech"] },
  { title: "Linus Torvalds", tags: ["#tech"] },
  { title: "Steve Jobs", tags: ["#tech"] },
  { title: "Alexander Graham Bell", tags: ["#science", "#tech"] },
  { title: "Wright brothers", tags: ["#history", "#tech"] },
  { title: "Henry Ford", tags: ["#history", "#tech"] },
  { title: "Mahatma Gandhi", tags: ["#history", "#philosophy"] },
  { title: "Nelson Mandela", tags: ["#history"] },
  { title: "Martin Luther King Jr.", tags: ["#history"] },
  { title: "Mother Teresa", tags: ["#history"] },

  // 🌍 Cultures & places
  { title: "Japan", tags: ["#culture", "#geography"] },
  { title: "Iceland", tags: ["#nature", "#geography"] },
  { title: "Norway", tags: ["#geography", "#culture"] },
  { title: "Sahara", tags: ["#nature", "#geography"] },
  { title: "Himalayas", tags: ["#nature", "#geography"] },
  { title: "Galápagos Islands", tags: ["#nature"] },
  { title: "Madagascar", tags: ["#nature", "#geography"] },
  { title: "New Zealand", tags: ["#geography", "#nature"] },
  { title: "Tea culture", tags: ["#culture"] },
  { title: "Coffee", tags: ["#culture"] },
  { title: "Chocolate", tags: ["#culture", "#fun"] },
  { title: "Mythology", tags: ["#culture", "#history"] },
  { title: "Norse mythology", tags: ["#culture", "#history"] },
  { title: "Greek mythology", tags: ["#culture", "#history"] },
  { title: "Egyptian mythology", tags: ["#culture", "#history"] },
  { title: "Japanese mythology", tags: ["#culture", "#history"] },
  { title: "Sushi", tags: ["#culture", "#fun"] },
  { title: "Pizza", tags: ["#culture", "#fun"] },
  { title: "Plov", tags: ["#culture", "#uzbek"] },
  { title: "Uzbek cuisine", tags: ["#culture", "#uzbek"] },
  { title: "Karakum Desert", tags: ["#nature", "#geography"] },
  { title: "Aral Sea", tags: ["#nature", "#geography"] },
  { title: "Tian Shan", tags: ["#nature", "#geography"] },
  { title: "Pamir Mountains", tags: ["#nature", "#geography"] },
  { title: "Festival", tags: ["#culture"] },
  { title: "Navruz", tags: ["#culture", "#uzbek"] },
  { title: "Diwali", tags: ["#culture"] },
  { title: "Lunar New Year", tags: ["#culture"] },

  // 🧮 Math
  { title: "Pi", tags: ["#math"] }, { title: "Euler's number", tags: ["#math"] },
  { title: "Golden ratio", tags: ["#math", "#art"] },
  { title: "Fibonacci sequence", tags: ["#math"] },
  { title: "Prime number", tags: ["#math"] },
  { title: "Infinity", tags: ["#math", "#philosophy"] },
  { title: "Game theory", tags: ["#math", "#science"] },
  { title: "Chaos theory", tags: ["#math", "#science"] },
  { title: "Topology", tags: ["#math"] }, { title: "Geometry", tags: ["#math"] },
  { title: "Algebra", tags: ["#math"] }, { title: "Calculus", tags: ["#math"] },
  { title: "Statistics", tags: ["#math"] }, { title: "Probability", tags: ["#math"] },
  { title: "Fractal", tags: ["#math", "#art"] },
  { title: "Pythagorean theorem", tags: ["#math"] },
  { title: "Euclid", tags: ["#math", "#history"] },
  { title: "Archimedes", tags: ["#math", "#science", "#history"] },
  { title: "Leonhard Euler", tags: ["#math", "#history"] },
  { title: "Carl Friedrich Gauss", tags: ["#math", "#history"] },
  { title: "Srinivasa Ramanujan", tags: ["#math", "#history"] },
  { title: "Mathematical constant", tags: ["#math"] },
  { title: "Set theory", tags: ["#math"] },
  { title: "Mathematical proof", tags: ["#math"] },

  // 🎵 Music
  { title: "Classical music", tags: ["#music", "#art"] },
  { title: "Jazz", tags: ["#music"] }, { title: "Symphony", tags: ["#music"] },
  { title: "Opera", tags: ["#music", "#art"] },
  { title: "Ludwig van Beethoven", tags: ["#music", "#history"] },
  { title: "Wolfgang Amadeus Mozart", tags: ["#music", "#history"] },
  { title: "Johann Sebastian Bach", tags: ["#music", "#history"] },
  { title: "Frédéric Chopin", tags: ["#music", "#history"] },
  { title: "Pyotr Ilyich Tchaikovsky", tags: ["#music", "#history"] },
  { title: "Antonio Vivaldi", tags: ["#music", "#history"] },
  { title: "Piano", tags: ["#music"] }, { title: "Violin", tags: ["#music"] },
  { title: "Guitar", tags: ["#music"] }, { title: "Drum", tags: ["#music"] },
  { title: "Music theory", tags: ["#music"] },
  { title: "Folk music", tags: ["#music", "#culture"] },
  { title: "Uzbek music", tags: ["#music", "#culture", "#uzbek"] },
  { title: "Shashmaqam", tags: ["#music", "#culture", "#uzbek"] },

  // 🐾 Nature
  { title: "Octopus", tags: ["#nature", "#fun"] },
  { title: "Honey bee", tags: ["#nature", "#fun"] },
  { title: "Tardigrade", tags: ["#nature", "#science", "#fun"] },
  { title: "Axolotl", tags: ["#nature", "#fun"] },
  { title: "Dolphin", tags: ["#nature"] }, { title: "Whale", tags: ["#nature"] },
  { title: "Cheetah", tags: ["#nature"] }, { title: "Lion", tags: ["#nature"] },
  { title: "Tiger", tags: ["#nature"] }, { title: "Elephant", tags: ["#nature"] },
  { title: "Giraffe", tags: ["#nature"] }, { title: "Penguin", tags: ["#nature"] },
  { title: "Polar bear", tags: ["#nature"] },
  { title: "Eagle", tags: ["#nature"] }, { title: "Owl", tags: ["#nature"] },
  { title: "Hummingbird", tags: ["#nature", "#fun"] },
  { title: "Butterfly", tags: ["#nature", "#fun"] },
  { title: "Mushroom", tags: ["#nature", "#science"] },
  { title: "Bioluminescence", tags: ["#nature", "#science", "#fun"] },
  { title: "Tree", tags: ["#nature"] }, { title: "Bonsai", tags: ["#nature", "#culture"] },
  { title: "Sequoia", tags: ["#nature"] },
  { title: "Bamboo", tags: ["#nature"] },
  { title: "Cactus", tags: ["#nature"] },

  // 🎮 Fun ideas / culture
  { title: "Chess", tags: ["#fun", "#culture"] },
  { title: "Go (game)", tags: ["#fun", "#culture"] },
  { title: "Rubik's Cube", tags: ["#fun", "#math"] },
  { title: "Optical illusion", tags: ["#fun", "#science"] },
  { title: "Lucid dream", tags: ["#fun", "#science"] },
  { title: "Memory", tags: ["#science", "#fun"] },
  { title: "Dream", tags: ["#science", "#fun"] },
  { title: "Sleep", tags: ["#science", "#fun"] },
  { title: "Brain", tags: ["#science", "#biology"] },
  { title: "Heart", tags: ["#science", "#biology"] },
  { title: "Human eye", tags: ["#science", "#biology"] },
  { title: "Color", tags: ["#science", "#art", "#fun"] },
  { title: "Rainbow", tags: ["#nature", "#fun"] },
  { title: "Time", tags: ["#science", "#philosophy"] },
  { title: "Calendar", tags: ["#culture", "#history"] },
  { title: "Language", tags: ["#culture", "#science"] },
  { title: "Writing system", tags: ["#culture", "#history"] },
  { title: "Alphabet", tags: ["#culture", "#history"] },
  { title: "Emoji", tags: ["#culture", "#tech"] },
  { title: "Lego", tags: ["#fun", "#culture"] },
  { title: "Olympic Games", tags: ["#culture", "#history"] },
  { title: "Football", tags: ["#culture", "#fun"] },
  { title: "Basketball", tags: ["#culture", "#fun"] },
  { title: "Skateboarding", tags: ["#culture", "#fun"] },
  { title: "Surfing", tags: ["#culture", "#fun"] },
  { title: "Climbing", tags: ["#culture", "#fun"] },
  { title: "Marathon", tags: ["#culture", "#fun"] },

  // 🎬 Film & culture (safe)
  { title: "Akira Kurosawa", tags: ["#culture", "#art"] },
  { title: "Hayao Miyazaki", tags: ["#culture", "#art"] },
  { title: "Charlie Chaplin", tags: ["#culture", "#history"] },

  // 📐 Inventions & ideas
  { title: "Wheel", tags: ["#tech", "#history"] },
  { title: "Paper", tags: ["#tech", "#history"] },
  { title: "Steam engine", tags: ["#tech", "#history"] },
  { title: "Telegraph", tags: ["#tech", "#history"] },
  { title: "Telephone", tags: ["#tech", "#history"] },
  { title: "Television", tags: ["#tech", "#history"] },
  { title: "Camera", tags: ["#tech", "#art"] },
  { title: "Battery", tags: ["#tech", "#science"] },
  { title: "Vaccine", tags: ["#science", "#tech"] },
  { title: "Antibiotic", tags: ["#science", "#tech"] },
  { title: "Microscope", tags: ["#science", "#tech"] },
  { title: "Telescope", tags: ["#science", "#tech"] },
  { title: "Refrigerator", tags: ["#tech", "#history"] },
  { title: "Airplane", tags: ["#tech", "#history"] },
  { title: "Submarine", tags: ["#tech", "#history"] },
  { title: "Map", tags: ["#history", "#culture"] },
  { title: "Cartography", tags: ["#history", "#science"] },

  // 🌍 Geography & countries
  { title: "Japan", tags: ["#geography", "#culture"] }, { title: "Iceland", tags: ["#geography", "#nature"] },
  { title: "Norway", tags: ["#geography"] }, { title: "Finland", tags: ["#geography"] },
  { title: "New Zealand", tags: ["#geography"] }, { title: "Singapore", tags: ["#geography"] },
  { title: "South Korea", tags: ["#geography", "#culture"] }, { title: "Switzerland", tags: ["#geography"] },
  { title: "Brazil", tags: ["#geography"] }, { title: "Canada", tags: ["#geography"] },
  { title: "Australia", tags: ["#geography"] }, { title: "Kazakhstan", tags: ["#geography", "#uzbek"] },
  { title: "Kyrgyzstan", tags: ["#geography"] }, { title: "Tajikistan", tags: ["#geography"] },
  { title: "Turkmenistan", tags: ["#geography"] }, { title: "Turkey", tags: ["#geography", "#history"] },
  { title: "India", tags: ["#geography", "#culture"] }, { title: "China", tags: ["#geography", "#history"] },
  { title: "Egypt", tags: ["#geography", "#history"] }, { title: "Greece", tags: ["#geography", "#history"] },
  { title: "Italy", tags: ["#geography", "#history"] }, { title: "France", tags: ["#geography"] },
  { title: "Germany", tags: ["#geography"] }, { title: "Spain", tags: ["#geography"] },
  { title: "Mexico", tags: ["#geography"] }, { title: "Peru", tags: ["#geography", "#history"] },
  { title: "Sahara", tags: ["#nature", "#geography"] }, { title: "Himalayas", tags: ["#nature", "#geography"] },
  { title: "Andes", tags: ["#nature", "#geography"] }, { title: "Alps", tags: ["#nature", "#geography"] },
  { title: "Nile", tags: ["#nature", "#geography"] }, { title: "Amazon River", tags: ["#nature", "#geography"] },
  { title: "Pacific Ocean", tags: ["#nature"] }, { title: "Atlantic Ocean", tags: ["#nature"] },
  { title: "Indian Ocean", tags: ["#nature"] }, { title: "Arctic Ocean", tags: ["#nature"] },
  { title: "Lake Baikal", tags: ["#nature"] }, { title: "Aral Sea", tags: ["#nature", "#uzbek"] },
  { title: "Caspian Sea", tags: ["#nature", "#geography"] },

  // 🦁 Animals & biology
  { title: "Lion", tags: ["#nature", "#biology"] }, { title: "Tiger", tags: ["#nature", "#biology"] },
  { title: "Elephant", tags: ["#nature", "#biology"] }, { title: "Giraffe", tags: ["#nature"] },
  { title: "Whale", tags: ["#nature"] }, { title: "Blue whale", tags: ["#nature"] },
  { title: "Dolphin", tags: ["#nature"] }, { title: "Octopus", tags: ["#nature"] },
  { title: "Shark", tags: ["#nature"] }, { title: "Eagle", tags: ["#nature"] },
  { title: "Owl", tags: ["#nature"] }, { title: "Penguin", tags: ["#nature"] },
  { title: "Polar bear", tags: ["#nature"] }, { title: "Cheetah", tags: ["#nature"] },
  { title: "Wolf", tags: ["#nature"] }, { title: "Honey bee", tags: ["#nature", "#biology"] },
  { title: "Ant", tags: ["#nature", "#biology"] }, { title: "Butterfly", tags: ["#nature"] },
  { title: "Hummingbird", tags: ["#nature"] }, { title: "Komodo dragon", tags: ["#nature"] },
  { title: "Axolotl", tags: ["#nature"] }, { title: "Tardigrade", tags: ["#science", "#biology"] },
  { title: "Coral", tags: ["#nature"] }, { title: "Jellyfish", tags: ["#nature"] },
  { title: "Migration (biology)", tags: ["#nature", "#biology"] },
  { title: "Extinction", tags: ["#science", "#nature"] },
  { title: "Endangered species", tags: ["#nature"] },
  { title: "Dinosaur", tags: ["#science", "#history"] }, { title: "Tyrannosaurus", tags: ["#science", "#history"] },
  { title: "Fossil", tags: ["#science", "#history"] }, { title: "Paleontology", tags: ["#science"] },

  // 🧠 Mind, body, health
  { title: "Brain", tags: ["#science", "#biology"] }, { title: "Memory", tags: ["#science"] },
  { title: "Sleep", tags: ["#science", "#health"] }, { title: "Dream", tags: ["#science"] },
  { title: "Nutrition", tags: ["#health"] }, { title: "Exercise", tags: ["#health"] },
  { title: "Heart", tags: ["#science", "#biology"] }, { title: "Eye", tags: ["#science", "#biology"] },
  { title: "Immune system", tags: ["#science", "#health"] },
  { title: "Microbiome", tags: ["#science", "#health"] },
  { title: "Mental health", tags: ["#health"] }, { title: "Mindfulness", tags: ["#health"] },
  { title: "Meditation", tags: ["#health", "#culture"] },
  { title: "Stress (biology)", tags: ["#science", "#health"] },
  { title: "Habit", tags: ["#health", "#psychology"] },
  { title: "Cognitive bias", tags: ["#psychology"] }, { title: "Critical thinking", tags: ["#psychology"] },
  { title: "Emotional intelligence", tags: ["#psychology"] },
  { title: "Growth mindset", tags: ["#psychology"] },

  // 🎨 Art, music, culture
  { title: "Leonardo da Vinci", tags: ["#art", "#history"] },
  { title: "Vincent van Gogh", tags: ["#art"] }, { title: "Pablo Picasso", tags: ["#art"] },
  { title: "Michelangelo", tags: ["#art", "#history"] }, { title: "Frida Kahlo", tags: ["#art"] },
  { title: "Impressionism", tags: ["#art"] }, { title: "Cubism", tags: ["#art"] },
  { title: "Origami", tags: ["#art", "#culture"] }, { title: "Calligraphy", tags: ["#art"] },
  { title: "Jazz", tags: ["#music", "#culture"] }, { title: "Classical music", tags: ["#music"] },
  { title: "Ludwig van Beethoven", tags: ["#music", "#history"] },
  { title: "Wolfgang Amadeus Mozart", tags: ["#music", "#history"] },
  { title: "Piano", tags: ["#music"] }, { title: "Guitar", tags: ["#music"] },
  { title: "Cinema", tags: ["#culture"] }, { title: "Animation", tags: ["#art", "#culture"] },
  { title: "Photography", tags: ["#art"] }, { title: "Architecture", tags: ["#art"] },
  { title: "Gothic architecture", tags: ["#art", "#history"] },
  { title: "Islamic architecture", tags: ["#art", "#history", "#uzbek"] },
  { title: "Taj Mahal", tags: ["#history", "#culture"] },
  { title: "Eiffel Tower", tags: ["#culture", "#history"] },
  { title: "Great Wall of China", tags: ["#history", "#culture"] },
  { title: "Pyramids of Giza", tags: ["#history"] },
  { title: "Colosseum", tags: ["#history"] }, { title: "Stonehenge", tags: ["#history"] },
  { title: "Machu Picchu", tags: ["#history"] },

  // 🧮 Math & ideas
  { title: "Pi", tags: ["#math"] }, { title: "Golden ratio", tags: ["#math", "#art"] },
  { title: "Fibonacci sequence", tags: ["#math"] }, { title: "Prime number", tags: ["#math"] },
  { title: "Geometry", tags: ["#math"] }, { title: "Algebra", tags: ["#math"] },
  { title: "Calculus", tags: ["#math"] }, { title: "Statistics", tags: ["#math"] },
  { title: "Probability", tags: ["#math"] }, { title: "Game theory", tags: ["#math"] },
  { title: "Fractal", tags: ["#math", "#art"] }, { title: "Topology", tags: ["#math"] },
  { title: "Infinity", tags: ["#math", "#philosophy"] },

  // 🧭 Explorers, scientists, thinkers
  { title: "Albert Einstein", tags: ["#science", "#history"] },
  { title: "Isaac Newton", tags: ["#science", "#history"] },
  { title: "Marie Curie", tags: ["#science", "#history"] },
  { title: "Nikola Tesla", tags: ["#science", "#history"] },
  { title: "Galileo Galilei", tags: ["#science", "#history"] },
  { title: "Charles Darwin", tags: ["#science", "#history"] },
  { title: "Stephen Hawking", tags: ["#science"] },
  { title: "Carl Sagan", tags: ["#science"] }, { title: "Ada Lovelace", tags: ["#tech", "#history"] },
  { title: "Alan Turing", tags: ["#tech", "#history"] },
  { title: "Grace Hopper", tags: ["#tech", "#history"] },
  { title: "Katherine Johnson", tags: ["#science", "#space"] },
  { title: "Mahatma Gandhi", tags: ["#history"] }, { title: "Nelson Mandela", tags: ["#history"] },
  { title: "Rosa Parks", tags: ["#history"] }, { title: "Martin Luther King Jr.", tags: ["#history"] },
  { title: "Confucius", tags: ["#philosophy", "#history"] },
  { title: "Socrates", tags: ["#philosophy", "#history"] },
  { title: "Plato", tags: ["#philosophy", "#history"] },
  { title: "Aristotle", tags: ["#philosophy", "#history"] },
  { title: "Avicenna", tags: ["#philosophy", "#history", "#uzbek"] },
  { title: "Al-Khwarizmi", tags: ["#math", "#history", "#uzbek"] },
  { title: "Al-Biruni", tags: ["#science", "#history", "#uzbek"] },
  { title: "Ulugh Beg", tags: ["#science", "#history", "#uzbek"] },
  { title: "Mirzo Ulugbek Observatory", tags: ["#history", "#uzbek"] },
  { title: "Amir Timur", tags: ["#history", "#uzbek"] },
  { title: "Babur", tags: ["#history", "#uzbek"] },

  // 🌐 Languages & ideas
  { title: "Language", tags: ["#culture"] }, { title: "Linguistics", tags: ["#culture"] },
  { title: "Writing system", tags: ["#culture", "#history"] },
  { title: "Alphabet", tags: ["#culture"] }, { title: "Esperanto", tags: ["#culture"] },
  { title: "Sign language", tags: ["#culture"] },

  // 🍵 Food & everyday wonder
  { title: "Coffee", tags: ["#culture"] }, { title: "Tea", tags: ["#culture"] },
  { title: "Chocolate", tags: ["#culture"] }, { title: "Bread", tags: ["#culture"] },
  { title: "Plov", tags: ["#culture", "#uzbek"] }, { title: "Samsa", tags: ["#culture", "#uzbek"] },
  { title: "Spice", tags: ["#culture"] }, { title: "Honey", tags: ["#nature", "#culture"] },

  // 🏅 Sports & games
  { title: "Olympic Games", tags: ["#culture", "#history"] },
  { title: "Football", tags: ["#culture"] }, { title: "Chess", tags: ["#culture", "#math"] },
  { title: "Go (game)", tags: ["#culture", "#math"] },
  { title: "Basketball", tags: ["#culture"] }, { title: "Tennis", tags: ["#culture"] },
  { title: "Marathon", tags: ["#culture", "#history"] },

  // 🏗️ Engineering marvels
  { title: "Burj Khalifa", tags: ["#tech", "#culture"] },
  { title: "Channel Tunnel", tags: ["#tech"] },
  { title: "Panama Canal", tags: ["#tech", "#history"] },
  { title: "Suez Canal", tags: ["#tech", "#history"] },
  { title: "Hoover Dam", tags: ["#tech", "#history"] },
  { title: "Golden Gate Bridge", tags: ["#tech", "#culture"] },
  { title: "Statue of Liberty", tags: ["#culture", "#history"] },

  // ─── Massive expansion: 500+ more curated, safe, age-appropriate topics ───
  // 🚀 Space & cosmology
  { title: "Exoplanet", tags: ["#space", "#science"] },
  { title: "Kepler-186f", tags: ["#space"] }, { title: "Proxima Centauri", tags: ["#space"] },
  { title: "Alpha Centauri", tags: ["#space"] }, { title: "Sirius", tags: ["#space"] },
  { title: "Betelgeuse", tags: ["#space"] }, { title: "Polaris", tags: ["#space"] },
  { title: "Orion (constellation)", tags: ["#space"] },
  { title: "Constellation", tags: ["#space"] }, { title: "Zodiac", tags: ["#space", "#culture"] },
  { title: "Light-year", tags: ["#space", "#science"] },
  { title: "Parsec", tags: ["#space"] }, { title: "Cosmic microwave background", tags: ["#space", "#science"] },
  { title: "Event horizon", tags: ["#space", "#physics"] },
  { title: "Wormhole", tags: ["#space", "#physics"] },
  { title: "Multiverse", tags: ["#space", "#physics"] },
  { title: "String theory", tags: ["#science", "#physics"] },
  { title: "Standard Model", tags: ["#science", "#physics"] },
  { title: "Higgs boson", tags: ["#science", "#physics"] },
  { title: "Particle accelerator", tags: ["#science", "#tech"] },
  { title: "CERN", tags: ["#science", "#tech"] },
  { title: "Large Hadron Collider", tags: ["#science", "#tech"] },
  { title: "Antimatter", tags: ["#science", "#physics"] },
  { title: "Plasma (physics)", tags: ["#science", "#physics"] },
  { title: "Pulsar", tags: ["#space"] }, { title: "Quasar", tags: ["#space"] },
  { title: "White dwarf", tags: ["#space"] }, { title: "Red giant", tags: ["#space"] },
  { title: "Solar flare", tags: ["#space"] }, { title: "Solar eclipse", tags: ["#space", "#nature"] },
  { title: "Lunar eclipse", tags: ["#space", "#nature"] },
  { title: "Meteor shower", tags: ["#space", "#nature"] },
  { title: "Halley's Comet", tags: ["#space"] },
  { title: "Voyager 1", tags: ["#space", "#tech"] }, { title: "Voyager 2", tags: ["#space", "#tech"] },
  { title: "Curiosity (rover)", tags: ["#space", "#tech"] },
  { title: "Perseverance (rover)", tags: ["#space", "#tech"] },
  { title: "Ingenuity (helicopter)", tags: ["#space", "#tech"] },
  { title: "Cassini–Huygens", tags: ["#space", "#tech"] },
  { title: "New Horizons", tags: ["#space", "#tech"] },
  { title: "Sputnik 1", tags: ["#space", "#history"] },
  { title: "Yuri Gagarin", tags: ["#space", "#history"] },
  { title: "Neil Armstrong", tags: ["#space", "#history"] },
  { title: "Buzz Aldrin", tags: ["#space", "#history"] },
  { title: "Sally Ride", tags: ["#space", "#history"] },
  { title: "Valentina Tereshkova", tags: ["#space", "#history"] },
  { title: "Astronomical unit", tags: ["#space", "#science"] },
  { title: "Habitable zone", tags: ["#space", "#science"] },
  { title: "Astrobiology", tags: ["#space", "#science"] },
  { title: "Drake equation", tags: ["#space", "#science"] },
  { title: "Fermi paradox", tags: ["#space", "#philosophy"] },

  // 🌍 Earth science & geology
  { title: "Mineral", tags: ["#science", "#nature"] },
  { title: "Crystal", tags: ["#science", "#nature"] },
  { title: "Quartz", tags: ["#science", "#nature"] },
  { title: "Rock cycle", tags: ["#science", "#nature"] },
  { title: "Fossil fuel", tags: ["#science", "#nature"] },
  { title: "Geology", tags: ["#science"] }, { title: "Geyser", tags: ["#nature"] },
  { title: "Hot spring", tags: ["#nature"] }, { title: "Cenote", tags: ["#nature"] },
  { title: "Iceberg", tags: ["#nature"] }, { title: "Permafrost", tags: ["#nature", "#science"] },
  { title: "Aurora borealis", tags: ["#nature"] }, { title: "Aurora australis", tags: ["#nature"] },
  { title: "Cloud", tags: ["#nature", "#science"] },
  { title: "Lightning", tags: ["#nature", "#science"] },
  { title: "Thunderstorm", tags: ["#nature"] },
  { title: "Monsoon", tags: ["#nature"] }, { title: "El Niño", tags: ["#nature"] },
  { title: "Jet stream", tags: ["#nature", "#science"] },
  { title: "Continental drift", tags: ["#science"] },
  { title: "Pangaea", tags: ["#science", "#history"] },
  { title: "Geological time scale", tags: ["#science"] },
  { title: "Cambrian explosion", tags: ["#science"] },
  { title: "Mass extinction", tags: ["#science"] },
  { title: "Ice age", tags: ["#science"] },
  { title: "Earth's magnetic field", tags: ["#science", "#nature"] },
  { title: "Mantle (geology)", tags: ["#science"] },
  { title: "Earth's core", tags: ["#science"] },

  // 🌱 Biology & life
  { title: "Cell (biology)", tags: ["#science", "#biology"] },
  { title: "Mitochondrion", tags: ["#science", "#biology"] },
  { title: "Genetics", tags: ["#science", "#biology"] },
  { title: "Gene", tags: ["#science", "#biology"] },
  { title: "Genome", tags: ["#science", "#biology"] },
  { title: "Human genome", tags: ["#science", "#biology"] },
  { title: "Stem cell", tags: ["#science", "#biology"] },
  { title: "Protein", tags: ["#science", "#biology"] },
  { title: "Enzyme", tags: ["#science", "#biology"] },
  { title: "Virus", tags: ["#science", "#biology"] },
  { title: "Bacteria", tags: ["#science", "#biology"] },
  { title: "Fungus", tags: ["#science", "#biology"] },
  { title: "Plant", tags: ["#science", "#biology", "#nature"] },
  { title: "Tree of life (biology)", tags: ["#science", "#biology"] },
  { title: "Symbiosis", tags: ["#science", "#nature"] },
  { title: "Food chain", tags: ["#science", "#nature"] },
  { title: "Biodiversity", tags: ["#science", "#nature"] },
  { title: "Conservation biology", tags: ["#science", "#nature"] },
  { title: "Pollination", tags: ["#science", "#nature"] },
  { title: "Migration (ecology)", tags: ["#science", "#nature"] },
  { title: "Camouflage", tags: ["#science", "#nature"] },
  { title: "Mimicry", tags: ["#science", "#nature"] },
  { title: "Hibernation", tags: ["#science", "#nature"] },
  { title: "Metamorphosis", tags: ["#science", "#nature"] },
  { title: "Coevolution", tags: ["#science", "#biology"] },

  // 🦒 Animals (more)
  { title: "Red panda", tags: ["#nature"] }, { title: "Giant panda", tags: ["#nature"] },
  { title: "Koala", tags: ["#nature"] }, { title: "Kangaroo", tags: ["#nature"] },
  { title: "Sloth", tags: ["#nature"] }, { title: "Capybara", tags: ["#nature"] },
  { title: "Platypus", tags: ["#nature"] }, { title: "Echidna", tags: ["#nature"] },
  { title: "Snow leopard", tags: ["#nature"] }, { title: "Jaguar", tags: ["#nature"] },
  { title: "Leopard", tags: ["#nature"] }, { title: "Lynx", tags: ["#nature"] },
  { title: "Fennec fox", tags: ["#nature"] }, { title: "Arctic fox", tags: ["#nature"] },
  { title: "Reindeer", tags: ["#nature"] }, { title: "Bison", tags: ["#nature"] },
  { title: "Moose", tags: ["#nature"] }, { title: "Manatee", tags: ["#nature"] },
  { title: "Sea otter", tags: ["#nature"] }, { title: "Beluga whale", tags: ["#nature"] },
  { title: "Narwhal", tags: ["#nature"] }, { title: "Orca", tags: ["#nature"] },
  { title: "Manta ray", tags: ["#nature"] }, { title: "Whale shark", tags: ["#nature"] },
  { title: "Seahorse", tags: ["#nature"] }, { title: "Pufferfish", tags: ["#nature"] },
  { title: "Anglerfish", tags: ["#nature"] }, { title: "Cuttlefish", tags: ["#nature"] },
  { title: "Mantis shrimp", tags: ["#nature"] }, { title: "Praying mantis", tags: ["#nature"] },
  { title: "Dragonfly", tags: ["#nature"] }, { title: "Firefly", tags: ["#nature"] },
  { title: "Ladybug", tags: ["#nature"] }, { title: "Stick insect", tags: ["#nature"] },
  { title: "Peacock", tags: ["#nature"] }, { title: "Flamingo", tags: ["#nature"] },
  { title: "Kingfisher", tags: ["#nature"] }, { title: "Albatross", tags: ["#nature"] },
  { title: "Toucan", tags: ["#nature"] }, { title: "Macaw", tags: ["#nature"] },
  { title: "Komodo dragon", tags: ["#nature"] }, { title: "Galápagos tortoise", tags: ["#nature"] },
  { title: "Chameleon", tags: ["#nature"] }, { title: "Gecko", tags: ["#nature"] },
  { title: "Horseshoe crab", tags: ["#nature"] },
  { title: "Bald eagle", tags: ["#nature"] },

  // 🦖 Dinosaurs & paleontology
  { title: "Triceratops", tags: ["#science", "#history"] },
  { title: "Stegosaurus", tags: ["#science", "#history"] },
  { title: "Velociraptor", tags: ["#science", "#history"] },
  { title: "Brachiosaurus", tags: ["#science", "#history"] },
  { title: "Pterosaur", tags: ["#science", "#history"] },
  { title: "Spinosaurus", tags: ["#science", "#history"] },
  { title: "Mammoth", tags: ["#science", "#history"] },
  { title: "Saber-toothed cat", tags: ["#science", "#history"] },
  { title: "Archaeopteryx", tags: ["#science", "#history"] },
  { title: "Trilobite", tags: ["#science", "#history"] },
  { title: "Chicxulub crater", tags: ["#science", "#history"] },

  // 💻 Computing & tech (more)
  { title: "Algorithmic complexity", tags: ["#tech", "#math"] },
  { title: "Binary number", tags: ["#tech", "#math"] },
  { title: "Boolean algebra", tags: ["#tech", "#math"] },
  { title: "Logic gate", tags: ["#tech", "#science"] },
  { title: "Transistor", tags: ["#tech", "#science"] },
  { title: "Integrated circuit", tags: ["#tech"] },
  { title: "Microprocessor", tags: ["#tech"] },
  { title: "ENIAC", tags: ["#tech", "#history"] },
  { title: "Difference engine", tags: ["#tech", "#history"] },
  { title: "Charles Babbage", tags: ["#tech", "#history"] },
  { title: "Compiler", tags: ["#tech"] }, { title: "Operating system kernel", tags: ["#tech"] },
  { title: "HTTP", tags: ["#tech"] }, { title: "TCP/IP", tags: ["#tech"] },
  { title: "DNS", tags: ["#tech"] }, { title: "URL", tags: ["#tech"] },
  { title: "HTML", tags: ["#tech"] }, { title: "CSS", tags: ["#tech"] },
  { title: "Git", tags: ["#tech"] }, { title: "GitHub", tags: ["#tech"] },
  { title: "API", tags: ["#tech"] }, { title: "Database", tags: ["#tech"] },
  { title: "SQL", tags: ["#tech"] }, { title: "Encryption", tags: ["#tech", "#math"] },
  { title: "Public-key cryptography", tags: ["#tech", "#math"] },
  { title: "RSA (cryptosystem)", tags: ["#tech", "#math"] },
  { title: "Open source", tags: ["#tech", "#culture"] },
  { title: "Internet of things", tags: ["#tech"] },
  { title: "Smart home", tags: ["#tech"] },
  { title: "Drone", tags: ["#tech"] }, { title: "CubeSat", tags: ["#tech", "#space"] },
  { title: "Brain–computer interface", tags: ["#tech", "#science"] },
  { title: "Augmented intelligence", tags: ["#tech", "#ai"] },
  { title: "GPT (model)", tags: ["#tech", "#ai"] },
  { title: "Transformer (machine learning model)", tags: ["#tech", "#ai"] },
  { title: "Reinforcement learning", tags: ["#tech", "#ai"] },
  { title: "Computer graphics", tags: ["#tech", "#art"] },
  { title: "Ray tracing (graphics)", tags: ["#tech", "#art"] },
  { title: "Video game", tags: ["#tech", "#fun"] },
  { title: "History of video games", tags: ["#tech", "#culture"] },
  { title: "Esports", tags: ["#culture", "#fun"] },

  // 🏛️ History (more, safe)
  { title: "Hammurabi", tags: ["#history"] }, { title: "Code of Hammurabi", tags: ["#history"] },
  { title: "Hatshepsut", tags: ["#history"] }, { title: "Cleopatra", tags: ["#history"] },
  { title: "Tutankhamun", tags: ["#history"] }, { title: "Ramses II", tags: ["#history"] },
  { title: "Alexander the Great", tags: ["#history"] },
  { title: "Julius Caesar", tags: ["#history"] }, { title: "Augustus", tags: ["#history"] },
  { title: "Constantine the Great", tags: ["#history"] },
  { title: "Charlemagne", tags: ["#history"] },
  { title: "Joan of Arc", tags: ["#history"] },
  { title: "Marco Polo", tags: ["#history"] },
  { title: "Ibn Battuta", tags: ["#history"] }, { title: "Zheng He", tags: ["#history"] },
  { title: "Christopher Columbus", tags: ["#history"] },
  { title: "Ferdinand Magellan", tags: ["#history"] },
  { title: "James Cook", tags: ["#history"] },
  { title: "Roald Amundsen", tags: ["#history"] },
  { title: "Ernest Shackleton", tags: ["#history"] },
  { title: "Amelia Earhart", tags: ["#history"] },
  { title: "Neolithic Revolution", tags: ["#history"] },
  { title: "Bronze Age", tags: ["#history"] }, { title: "Iron Age", tags: ["#history"] },
  { title: "Hellenistic period", tags: ["#history"] },
  { title: "Pax Romana", tags: ["#history"] },
  { title: "Tang dynasty culture", tags: ["#history", "#culture"] },
  { title: "Heian period", tags: ["#history", "#culture"] },
  { title: "Meiji Restoration", tags: ["#history"] },
  { title: "Renaissance humanism", tags: ["#history", "#philosophy"] },
  { title: "Reformation", tags: ["#history"] },
  { title: "Age of Sail", tags: ["#history"] },
  { title: "Underground Railroad", tags: ["#history"] },
  { title: "Suffragette", tags: ["#history"] },
  { title: "Women's suffrage", tags: ["#history"] },
  { title: "Civil rights movement", tags: ["#history"] },
  { title: "Moon landing", tags: ["#history", "#space"] },

  // 🇺🇿 Uzbek/Central Asian heritage (more)
  { title: "Andijan", tags: ["#uzbek", "#geography"] },
  { title: "Fergana Valley", tags: ["#uzbek", "#geography"] },
  { title: "Nukus", tags: ["#uzbek", "#geography"] },
  { title: "Khorezm Region", tags: ["#uzbek", "#geography"] },
  { title: "Surxondaryo Region", tags: ["#uzbek", "#geography"] },
  { title: "Zarafshan River", tags: ["#uzbek", "#nature"] },
  { title: "Amu Darya", tags: ["#uzbek", "#nature"] },
  { title: "Syr Darya", tags: ["#uzbek", "#nature"] },
  { title: "Chimgan", tags: ["#uzbek", "#nature"] },
  { title: "Kyzylkum Desert", tags: ["#uzbek", "#nature"] },
  { title: "Termez", tags: ["#uzbek", "#history"] },
  { title: "Shahrisabz", tags: ["#uzbek", "#history"] },
  { title: "Ak-Saray Palace", tags: ["#uzbek", "#history", "#art"] },
  { title: "Po-i-Kalyan", tags: ["#uzbek", "#history", "#art"] },
  { title: "Ark of Bukhara", tags: ["#uzbek", "#history"] },
  { title: "Mausoleum of Khoja Ahmed Yasawi", tags: ["#history", "#art"] },
  { title: "Itchan Kala", tags: ["#uzbek", "#history"] },
  { title: "Karakalpakstan", tags: ["#uzbek", "#geography"] },
  { title: "Uzbek language", tags: ["#uzbek", "#culture"] },
  { title: "Central Asia", tags: ["#geography", "#history"] },
  { title: "Turkic peoples", tags: ["#history", "#culture"] },
  { title: "Sogdia", tags: ["#history", "#uzbek"] },
  { title: "Khwarazmian dynasty", tags: ["#history", "#uzbek"] },
  { title: "Sufism", tags: ["#philosophy", "#culture"] },
  { title: "Doppi", tags: ["#uzbek", "#culture"] },
  { title: "Suzani", tags: ["#uzbek", "#art", "#culture"] },
  { title: "Atlas (textile)", tags: ["#uzbek", "#art"] },
  { title: "Lagman", tags: ["#uzbek", "#culture"] },
  { title: "Manti", tags: ["#uzbek", "#culture"] },
  { title: "Shashlik", tags: ["#uzbek", "#culture"] },

  // 🎨 Art (more)
  { title: "Claude Monet", tags: ["#art"] }, { title: "Pierre-Auguste Renoir", tags: ["#art"] },
  { title: "Paul Cézanne", tags: ["#art"] }, { title: "Edgar Degas", tags: ["#art"] },
  { title: "Henri Matisse", tags: ["#art"] }, { title: "Wassily Kandinsky", tags: ["#art"] },
  { title: "Piet Mondrian", tags: ["#art"] }, { title: "Salvador Dalí", tags: ["#art"] },
  { title: "Andy Warhol", tags: ["#art"] }, { title: "Georgia O'Keeffe", tags: ["#art"] },
  { title: "Yayoi Kusama", tags: ["#art"] }, { title: "Banksy", tags: ["#art", "#culture"] },
  { title: "Sandro Botticelli", tags: ["#art", "#history"] },
  { title: "Raphael", tags: ["#art", "#history"] }, { title: "Caravaggio", tags: ["#art", "#history"] },
  { title: "Rembrandt", tags: ["#art", "#history"] }, { title: "Johannes Vermeer", tags: ["#art", "#history"] },
  { title: "Edward Hopper", tags: ["#art"] }, { title: "Jackson Pollock", tags: ["#art"] },
  { title: "Color theory", tags: ["#art", "#science"] },
  { title: "Perspective (graphical)", tags: ["#art", "#math"] },
  { title: "Mosaic", tags: ["#art", "#history"] },
  { title: "Tessellation", tags: ["#art", "#math"] },
  { title: "M. C. Escher", tags: ["#art", "#math"] },
  { title: "Ukiyo-e", tags: ["#art", "#culture"] },
  { title: "Ikebana", tags: ["#art", "#culture"] },

  // 📚 Literature (more, safe)
  { title: "Jane Austen", tags: ["#literature"] },
  { title: "Charles Dickens", tags: ["#literature"] },
  { title: "Mark Twain", tags: ["#literature"] },
  { title: "Leo Tolstoy", tags: ["#literature"] },
  { title: "Fyodor Dostoevsky", tags: ["#literature"] },
  { title: "Anton Chekhov", tags: ["#literature"] },
  { title: "Victor Hugo", tags: ["#literature"] },
  { title: "Jules Verne", tags: ["#literature"] },
  { title: "H. G. Wells", tags: ["#literature"] },
  { title: "Isaac Asimov", tags: ["#literature"] },
  { title: "Arthur C. Clarke", tags: ["#literature"] },
  { title: "Ursula K. Le Guin", tags: ["#literature"] },
  { title: "Ray Bradbury", tags: ["#literature"] },
  { title: "J. R. R. Tolkien", tags: ["#literature"] },
  { title: "C. S. Lewis", tags: ["#literature"] },
  { title: "Roald Dahl", tags: ["#literature"] },
  { title: "Beowulf", tags: ["#literature", "#history"] },
  { title: "The Canterbury Tales", tags: ["#literature", "#history"] },
  { title: "The Divine Comedy", tags: ["#literature", "#history"] },
  { title: "Epic of Gilgamesh", tags: ["#literature", "#history"] },
  { title: "Mahabharata", tags: ["#literature", "#culture"] },
  { title: "Ramayana", tags: ["#literature", "#culture"] },
  { title: "Tale of Genji", tags: ["#literature", "#culture"] },
  { title: "Journey to the West", tags: ["#literature", "#culture"] },

  // 🧠 Philosophy & psychology (more)
  { title: "Categorical imperative", tags: ["#philosophy"] },
  { title: "Utilitarianism", tags: ["#philosophy"] },
  { title: "Logic", tags: ["#philosophy", "#math"] },
  { title: "Epistemology", tags: ["#philosophy"] },
  { title: "Metaphysics", tags: ["#philosophy"] },
  { title: "Ethics", tags: ["#philosophy"] },
  { title: "Aesthetics", tags: ["#philosophy", "#art"] },
  { title: "Buddhism", tags: ["#philosophy", "#culture"] },
  { title: "Taoism", tags: ["#philosophy", "#culture"] },
  { title: "Zen", tags: ["#philosophy", "#culture"] },
  { title: "Hannah Arendt", tags: ["#philosophy"] },
  { title: "Simone de Beauvoir", tags: ["#philosophy"] },
  { title: "Cognitive science", tags: ["#science", "#psychology"] },
  { title: "Neuroplasticity", tags: ["#science", "#psychology"] },
  { title: "Dunning–Kruger effect", tags: ["#psychology"] },
  { title: "Confirmation bias", tags: ["#psychology"] },
  { title: "Placebo", tags: ["#science", "#psychology"] },
  { title: "Flow (psychology)", tags: ["#psychology"] },
  { title: "Maslow's hierarchy of needs", tags: ["#psychology"] },
  { title: "Big Five personality traits", tags: ["#psychology"] },

  // 🎵 Music (more)
  { title: "Blues", tags: ["#music", "#culture"] },
  { title: "Rock music", tags: ["#music", "#culture"] },
  { title: "Hip hop music", tags: ["#music", "#culture"] },
  { title: "Electronic music", tags: ["#music", "#culture"] },
  { title: "Beatles", tags: ["#music", "#culture"] },
  { title: "Queen (band)", tags: ["#music", "#culture"] },
  { title: "Bob Dylan", tags: ["#music", "#culture"] },
  { title: "Johann Strauss II", tags: ["#music", "#history"] },
  { title: "Igor Stravinsky", tags: ["#music", "#history"] },
  { title: "Sergei Rachmaninoff", tags: ["#music", "#history"] },
  { title: "Hans Zimmer", tags: ["#music"] },
  { title: "Ennio Morricone", tags: ["#music"] },
  { title: "Joe Hisaishi", tags: ["#music"] },
  { title: "Orchestra", tags: ["#music"] }, { title: "Choir", tags: ["#music"] },
  { title: "Music notation", tags: ["#music"] },
  { title: "Dutar", tags: ["#music", "#uzbek"] }, { title: "Doira", tags: ["#music", "#uzbek"] },
  { title: "Rubab (instrument)", tags: ["#music", "#uzbek"] },

  // 🍃 Nature & ecology (more)
  { title: "Wetland", tags: ["#nature"] }, { title: "Mangrove", tags: ["#nature"] },
  { title: "Boreal forest", tags: ["#nature"] }, { title: "Coral bleaching", tags: ["#nature"] },
  { title: "Pollination crisis", tags: ["#nature"] },
  { title: "Wildfire", tags: ["#nature"] }, { title: "Drought", tags: ["#nature"] },
  { title: "Flood", tags: ["#nature"] },
  { title: "National park", tags: ["#nature"] },
  { title: "Yellowstone National Park", tags: ["#nature"] },
  { title: "Yosemite National Park", tags: ["#nature"] },
  { title: "Serengeti", tags: ["#nature"] },
  { title: "Plitvice Lakes National Park", tags: ["#nature"] },
  { title: "Banff National Park", tags: ["#nature"] },
  { title: "Salar de Uyuni", tags: ["#nature"] },
  { title: "Victoria Falls", tags: ["#nature"] },
  { title: "Iguazu Falls", tags: ["#nature"] },
  { title: "Lake Titicaca", tags: ["#nature"] },
  { title: "Galápagos National Park", tags: ["#nature"] },

  // 🌐 World cultures (more, safe)
  { title: "Origami crane", tags: ["#culture", "#art"] },
  { title: "Tea ceremony", tags: ["#culture", "#art"] },
  { title: "Kintsugi", tags: ["#culture", "#art"] },
  { title: "Wabi-sabi", tags: ["#culture", "#philosophy"] },
  { title: "Hygge", tags: ["#culture"] },
  { title: "Carnival", tags: ["#culture"] },
  { title: "Holi", tags: ["#culture"] },
  { title: "Ramadan", tags: ["#culture"] },
  { title: "Hanukkah", tags: ["#culture"] },
  { title: "Day of the Dead", tags: ["#culture"] },
  { title: "Chinese New Year", tags: ["#culture"] },
  { title: "Mid-Autumn Festival", tags: ["#culture"] },
  { title: "Sakura", tags: ["#culture", "#nature"] },
  { title: "Maasai people", tags: ["#culture"] },
  { title: "Inuit", tags: ["#culture"] },
  { title: "Sámi people", tags: ["#culture"] },
  { title: "Bedouin", tags: ["#culture"] },
  { title: "Mongolia", tags: ["#geography", "#culture"] },
  { title: "Bhutan", tags: ["#geography", "#culture"] },
  { title: "Nepal", tags: ["#geography", "#culture"] },
  { title: "Vietnam", tags: ["#geography", "#culture"] },
  { title: "Indonesia", tags: ["#geography", "#culture"] },
  { title: "Philippines", tags: ["#geography", "#culture"] },
  { title: "Thailand", tags: ["#geography", "#culture"] },
  { title: "Morocco", tags: ["#geography", "#culture"] },
  { title: "Ethiopia", tags: ["#geography", "#culture"] },
  { title: "Kenya", tags: ["#geography", "#culture"] },
  { title: "South Africa", tags: ["#geography", "#culture"] },
  { title: "Argentina", tags: ["#geography", "#culture"] },
  { title: "Chile", tags: ["#geography", "#culture"] },
  { title: "Cuba", tags: ["#geography", "#culture"] },
  { title: "Ireland", tags: ["#geography", "#culture"] },
  { title: "Scotland", tags: ["#geography", "#culture"] },
  { title: "Portugal", tags: ["#geography", "#culture"] },
  { title: "Netherlands", tags: ["#geography", "#culture"] },
  { title: "Sweden", tags: ["#geography", "#culture"] },
  { title: "Denmark", tags: ["#geography", "#culture"] },
  { title: "Estonia", tags: ["#geography", "#culture"] },

  // 🧮 Math (more)
  { title: "Number theory", tags: ["#math"] },
  { title: "Linear algebra", tags: ["#math"] },
  { title: "Differential equation", tags: ["#math"] },
  { title: "Graph theory", tags: ["#math"] },
  { title: "Mathematical induction", tags: ["#math"] },
  { title: "Logarithm", tags: ["#math"] },
  { title: "Trigonometry", tags: ["#math"] },
  { title: "Conic section", tags: ["#math"] },
  { title: "Möbius strip", tags: ["#math"] },
  { title: "Klein bottle", tags: ["#math"] },
  { title: "Four color theorem", tags: ["#math"] },
  { title: "Fermat's Last Theorem", tags: ["#math", "#history"] },
  { title: "Riemann hypothesis", tags: ["#math"] },
  { title: "Mandelbrot set", tags: ["#math", "#art"] },
  { title: "Sieve of Eratosthenes", tags: ["#math", "#history"] },
  { title: "Tower of Hanoi", tags: ["#math", "#fun"] },
  { title: "Knot theory", tags: ["#math"] },
  { title: "Hilbert's hotel", tags: ["#math", "#philosophy"] },

  // 🩺 Health & body (more, age-appropriate)
  { title: "Vitamin", tags: ["#health"] }, { title: "Protein (nutrient)", tags: ["#health"] },
  { title: "Carbohydrate", tags: ["#health"] }, { title: "Hydration", tags: ["#health"] },
  { title: "Cardiovascular fitness", tags: ["#health"] },
  { title: "Yoga", tags: ["#health", "#culture"] },
  { title: "Pilates", tags: ["#health"] },
  { title: "Running", tags: ["#health", "#fun"] },
  { title: "Cycling", tags: ["#health", "#fun"] },
  { title: "Swimming", tags: ["#health", "#fun"] },
  { title: "Hiking", tags: ["#health", "#fun", "#nature"] },
  { title: "Posture", tags: ["#health"] },
  { title: "Sleep cycle", tags: ["#health", "#science"] },
  { title: "Circadian rhythm", tags: ["#health", "#science"] },
  { title: "Microbiota", tags: ["#health", "#science"] },
  { title: "Immunization", tags: ["#health", "#science"] },
  { title: "First aid", tags: ["#health"] },
  { title: "Heart rate", tags: ["#health", "#science"] },

  // 🚀 Engineering & invention (more)
  { title: "Bridge engineering", tags: ["#tech"] },
  { title: "Skyscraper", tags: ["#tech", "#culture"] },
  { title: "Empire State Building", tags: ["#tech", "#culture"] },
  { title: "Sydney Opera House", tags: ["#tech", "#art"] },
  { title: "Sagrada Família", tags: ["#tech", "#art"] },
  { title: "Tower of London", tags: ["#history", "#culture"] },
  { title: "Petronas Towers", tags: ["#tech", "#culture"] },
  { title: "International Linear Collider", tags: ["#tech", "#science"] },
  { title: "Maglev", tags: ["#tech"] }, { title: "High-speed rail", tags: ["#tech"] },
  { title: "Shinkansen", tags: ["#tech", "#culture"] },
  { title: "Concorde", tags: ["#tech", "#history"] },
  { title: "Boeing 747", tags: ["#tech", "#history"] },
  { title: "Hyperloop", tags: ["#tech"] },
  { title: "Smart material", tags: ["#tech", "#science"] },
  { title: "Nanotechnology", tags: ["#tech", "#science"] },
  { title: "Graphene", tags: ["#tech", "#science"] },
  { title: "Carbon nanotube", tags: ["#tech", "#science"] },
  { title: "Solar panel", tags: ["#tech", "#science"] },
  { title: "Wind turbine", tags: ["#tech", "#science"] },
  { title: "Hydroelectricity", tags: ["#tech", "#science"] },
  { title: "Geothermal energy", tags: ["#tech", "#science"] },

  // 🎲 Games, puzzles, fun ideas
  { title: "Sudoku", tags: ["#fun", "#math"] },
  { title: "Crossword", tags: ["#fun", "#culture"] },
  { title: "Magic square", tags: ["#fun", "#math"] },
  { title: "Tangram", tags: ["#fun", "#math"] },
  { title: "Origami tessellations", tags: ["#fun", "#math", "#art"] },
  { title: "Card game", tags: ["#fun", "#culture"] },
  { title: "Board game", tags: ["#fun", "#culture"] },
  { title: "Backgammon", tags: ["#fun", "#culture"] },
  { title: "Mahjong", tags: ["#fun", "#culture"] },
  { title: "Speedcubing", tags: ["#fun", "#math"] },
  { title: "Mnemonic", tags: ["#fun", "#psychology"] },
  { title: "Memory champion", tags: ["#fun", "#psychology"] },

  // 🌌 Mind-bending ideas
  { title: "Schrödinger's cat", tags: ["#science", "#philosophy"] },
  { title: "Twin paradox", tags: ["#science", "#philosophy"] },
  { title: "Ship of Theseus", tags: ["#philosophy"] },
  { title: "Trolley problem", tags: ["#philosophy"] },
  { title: "Plato's Republic", tags: ["#philosophy", "#history"] },
  { title: "Butterfly effect", tags: ["#science", "#math"] },
  { title: "Heisenberg uncertainty principle", tags: ["#science", "#physics"] },
  { title: "Speed of light", tags: ["#science", "#physics"] },
  { title: "Time dilation", tags: ["#science", "#physics"] },
  { title: "Spacetime", tags: ["#science", "#physics"] },
  { title: "Relativity of simultaneity", tags: ["#science", "#physics"] },

  // 🌎 Languages & writing
  { title: "Japanese language", tags: ["#culture"] },
  { title: "Mandarin Chinese", tags: ["#culture"] },
  { title: "Arabic", tags: ["#culture"] }, { title: "Spanish language", tags: ["#culture"] },
  { title: "French language", tags: ["#culture"] },
  { title: "German language", tags: ["#culture"] },
  { title: "Russian language", tags: ["#culture"] },
  { title: "Korean language", tags: ["#culture"] },
  { title: "Hindi", tags: ["#culture"] }, { title: "Swahili", tags: ["#culture"] },
  { title: "Hieroglyph", tags: ["#culture", "#history"] },
  { title: "Cuneiform", tags: ["#culture", "#history"] },
  { title: "Latin", tags: ["#culture", "#history"] },
  { title: "Sanskrit", tags: ["#culture", "#history"] },
  { title: "Cyrillic script", tags: ["#culture"] },
  { title: "Pictograph", tags: ["#culture"] },

  // 🪙 Economics & ideas (intro-level)
  { title: "Money", tags: ["#culture", "#history"] },
  { title: "Barter", tags: ["#culture", "#history"] },
  { title: "Coin", tags: ["#culture", "#history"] },
  { title: "Stock market", tags: ["#culture"] },
  { title: "Supply and demand", tags: ["#culture"] },
  { title: "Inflation", tags: ["#culture"] },
  { title: "Bank", tags: ["#culture"] },
  { title: "Cryptocurrency", tags: ["#tech", "#culture"] },
  { title: "Bitcoin", tags: ["#tech", "#culture"] },

  // 🧪 Famous experiments
  { title: "Double-slit experiment", tags: ["#science", "#physics"] },
  { title: "Michelson–Morley experiment", tags: ["#science", "#physics"] },
  { title: "Millikan oil drop experiment", tags: ["#science", "#physics"] },
  { title: "Pavlov's dog", tags: ["#science", "#psychology"] },
  { title: "Stanford marshmallow experiment", tags: ["#psychology"] },
  { title: "Wright Flyer", tags: ["#tech", "#history"] },

  // 🪄 Modern wonders & quirky knowledge
  { title: "Self-healing material", tags: ["#tech", "#science"] },
  { title: "Spider silk", tags: ["#science", "#nature"] },
  { title: "Gecko (adhesion)", tags: ["#science", "#nature"] },
  { title: "Lotus effect", tags: ["#science", "#nature"] },
  { title: "Biomimicry", tags: ["#science", "#tech"] },
  { title: "Foley artist", tags: ["#culture", "#art"] },
  { title: "Stop motion", tags: ["#culture", "#art"] },
  { title: "Claymation", tags: ["#culture", "#art"] },
  { title: "Origami robotics", tags: ["#tech", "#art"] },
  { title: "Soft robotics", tags: ["#tech", "#science"] },
  { title: "Echolocation", tags: ["#science", "#nature"] },
  { title: "Bioluminescent algae", tags: ["#science", "#nature"] },

  // 🛸 Aviation & exploration
  { title: "Hot air balloon", tags: ["#tech", "#history"] },
  { title: "Airship", tags: ["#tech", "#history"] },
  { title: "Helicopter", tags: ["#tech"] },
  { title: "Glider (aircraft)", tags: ["#tech", "#fun"] },
  { title: "Bathysphere", tags: ["#tech", "#history"] },
  { title: "Deep-sea exploration", tags: ["#science", "#nature"] },
];

function shuffleSeeded<T>(arr: T[], seed: number): T[] {
  const a = arr.slice();
  let s = (seed || 1) & 0x7fffffff;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Dedupe TOPIC_POOL by title — the static array has some intentional repeats.
const DEDUPED_POOL: typeof TOPIC_POOL = (() => {
  const seen = new Set<string>();
  const out: typeof TOPIC_POOL = [];
  for (const t of TOPIC_POOL) {
    const key = t.title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
})();

// Lightweight thumbnail summary fetcher (just image + short description)
async function fetchThumbOnly(title: string, lang: "en" | "uz" = "en") {
  const s = await fetchWikiSummary(title, lang);
  if (!s) return { image: null, summary: null };
  if (!isSafeText(s.title) || !isSafeText(s.extract) || !isSafeText(s.description ?? "")) {
    return { image: null, summary: null };
  }
  return { image: s.thumbnail, summary: s.description ?? null };
}

// ─── Wikipedia: summary (REST v1) — for thumbnail + short description ──────
async function fetchWikiSummary(title: string, lang: "en" | "uz" = "en") {
  try {
    const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
      title.replace(/ /g, "_"),
    )}`;
    const r = await fetch(url, { headers: { "User-Agent": UA } });
    if (!r.ok) return null;
    const j = await r.json();
    return {
      title: j?.title ?? title,
      description: j?.description ?? null,
      extract: j?.extract ?? "",
      thumbnail: j?.thumbnail?.source ?? j?.originalimage?.source ?? null,
      pageid: j?.pageid ?? null,
      canonical: j?.content_urls?.desktop?.page ?? null,
    };
  } catch {
    return null;
  }
}

// ─── Section type (Medium-style article structure) ─────────────────────────
type Section =
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "image"; src: string; caption: string };

// Decode common HTML entities
function decodeEntities(s: string): string {
  return s
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&[a-z]+;/gi, " ");
}

// Strip HTML tags from a fragment, preserving text only
function stripTags(html: string): string {
  return decodeEntities(
    html
      .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, "") // citations [1]
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<[^>]+>/g, ""),
  ).replace(/\s+/g, " ").trim();
}

// Extract first src + alt from <img> tag
function parseImg(tag: string): { src: string; alt: string } | null {
  const srcMatch = tag.match(/\bsrc=["']([^"']+)["']/i);
  if (!srcMatch) return null;
  let src = srcMatch[1];
  if (src.startsWith("//")) src = "https:" + src;
  // skip tiny icons/edit icons
  if (/\/static\/images\//.test(src)) return null;
  if (/(magnify-clip|red-link|edit-icon)/i.test(src)) return null;
  const altMatch = tag.match(/\balt=["']([^"']*)["']/i);
  return { src, alt: altMatch ? decodeEntities(altMatch[1]) : "" };
}

// Parse Wikipedia article HTML into Medium-style sections.
// Uses MediaWiki Action API parse → text (HTML).
async function fetchWikiSections(
  title: string,
  lang: "en" | "uz" = "en",
): Promise<Section[]> {
  try {
    const url =
      `https://${lang}.wikipedia.org/w/api.php?action=parse&format=json&prop=text&redirects=1` +
      `&page=${encodeURIComponent(title.replace(/ /g, "_"))}&origin=*`;
    const r = await fetch(url, { headers: { "User-Agent": UA } });
    if (!r.ok) return [];
    const j = await r.json();
    const html: string = String(j?.parse?.text?.["*"] ?? "");
    if (!html) return [];

    const sections: Section[] = [];
    // Walk the HTML linearly with a regex tokenizer.
    // Match: <h2>, <h3>, <p>, <figure>, <img>
    const re =
      /<h2\b[^>]*>([\s\S]*?)<\/h2>|<h3\b[^>]*>([\s\S]*?)<\/h3>|<p\b[^>]*>([\s\S]*?)<\/p>|<figure\b[^>]*>([\s\S]*?)<\/figure>|<img\b[^>]*\/?>/gi;

    // Headings to skip (boilerplate)
    const SKIP_HEADINGS =
      /^(references|notes|further reading|external links|see also|bibliography|sources|footnotes|citations|works cited)$/i;

    let m: RegExpExecArray | null;
    let stop = false;
    let lastImg: string | null = null;
    while ((m = re.exec(html)) !== null) {
      if (stop) break;
      // <h2>
      if (m[1] !== undefined) {
        const text = stripTags(m[1]).replace(/\[edit\]$/i, "").trim();
        if (!text) continue;
        if (SKIP_HEADINGS.test(text)) { stop = true; break; }
        sections.push({ type: "heading", level: 2, text });
        continue;
      }
      // <h3>
      if (m[2] !== undefined) {
        const text = stripTags(m[2]).replace(/\[edit\]$/i, "").trim();
        if (!text || SKIP_HEADINGS.test(text)) continue;
        sections.push({ type: "heading", level: 3, text });
        continue;
      }
      // <p>
      if (m[3] !== undefined) {
        const text = stripTags(m[3]);
        if (text.length < 40) continue; // skip tiny stubs
        if (!isSafeText(text)) continue;
        sections.push({ type: "paragraph", text });
        continue;
      }
      // <figure>...<img>...<figcaption>...</figcaption></figure>
      if (m[4] !== undefined) {
        const inner = m[4];
        const imgTag = inner.match(/<img\b[^>]*\/?>/i)?.[0] ?? "";
        const img = imgTag ? parseImg(imgTag) : null;
        if (!img) continue;
        if (lastImg === img.src) continue;
        lastImg = img.src;
        const capMatch = inner.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
        const caption = capMatch ? stripTags(capMatch[1]) : img.alt;
        if (!isSafeText(caption)) continue;
        sections.push({ type: "image", src: img.src, caption });
        continue;
      }
      // bare <img>
      if (m[0]?.toLowerCase().startsWith("<img")) {
        const img = parseImg(m[0]);
        if (!img) continue;
        if (lastImg === img.src) continue;
        // Skip if inside an infobox icon — heuristic: tiny or no alt
        if (!img.alt) continue;
        lastImg = img.src;
        sections.push({ type: "image", src: img.src, caption: img.alt });
      }
    }

    // Cap total sections to avoid massive payloads (~200 sections plenty)
    return sections.slice(0, 200);
  } catch {
    return [];
  }
}

// Build a gloss list by intersecting article words with the user's vocab_words DB.
async function buildGlosses(supabase: any, body: string): Promise<any[]> {
  const tokens = Array.from(
    new Set((body.toLowerCase().match(/[a-z']+/g) ?? []).filter((w) => w.length > 3)),
  ).slice(0, 600);
  if (tokens.length === 0) return [];
  const { data, error } = await supabase
    .from("vocab_words")
    .select("id, word, definition, uzbek_translation, pronunciation, example_sentence")
    .in("word", tokens)
    .limit(80);
  if (error || !data) return [];
  return data.map((w: any) => ({
    word: String(w.word).toLowerCase(),
    definition_en: w.definition ?? "",
    translation_uz: w.uzbek_translation ?? "",
    ipa: w.pronunciation ?? "",
    example: w.example_sentence ?? "",
    vocab_word_id: w.id,
  }));
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json().catch(() => ({}));
    const seed = Number(body?.seed) || Date.now();
    const limit = Math.max(6, Math.min(30, Number(body?.limit) || 18));
    const tag: string | null =
      body?.tag && typeof body.tag === "string" ? String(body.tag).toLowerCase() : null;
    const mode: string = typeof body?.mode === "string" ? body.mode : "feed";
    const detailTitle: string | null =
      typeof body?.title === "string" && body.title ? String(body.title) : null;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // ─── MODE: titles — return ALL topics as lightweight stubs (instant) ───
    if (mode === "titles") {
      const filtered = tag
        ? DEDUPED_POOL.filter((t) => t.tags.some((x) => x.toLowerCase() === tag))
        : DEDUPED_POOL;
      const items = filtered.map((t) => ({
        kind: "wiki" as const,
        id: `wiki:${t.title}`,
        title: t.title,
        image: null,
        summary: null,
        body: "",
        sections: [],
        hashtags: t.tags,
        glosses: [],
        source_url: null,
        source_label: "Wikipedia",
        view_count: 0,
        lang: t.lang ?? "en",
      }));
      const allTags = Array.from(new Set(DEDUPED_POOL.flatMap((t) => t.tags))).sort();
      return new Response(
        JSON.stringify({ items, tags: allTags }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // ─── MODE: summary — batch-fetch just thumbnails + short descriptions ──
    // Used by the grid to lazily fill in card images as the user scrolls.
    if (mode === "summary") {
      const titles: string[] = Array.isArray(body?.titles)
        ? body.titles.filter((t: any) => typeof t === "string").slice(0, 24)
        : [];
      if (titles.length === 0) {
        return new Response(JSON.stringify({ items: [] }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const items = await Promise.all(
        titles.map(async (title) => {
          const topic = DEDUPED_POOL.find((t) => t.title === title);
          const lang = (topic?.lang ?? "en") as "en" | "uz";
          const { image, summary } = await fetchThumbOnly(title, lang);
          return { title, image, summary };
        }),
      );
      return new Response(JSON.stringify({ items }), {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
          // Cache thumbs at the edge for an hour to avoid hammering Wikipedia.
          "Cache-Control": "public, max-age=3600, s-maxage=3600",
        },
      });
    }

    // ─── MODE: detail — fetch a single full Wikipedia article ──────────────
    if (mode === "detail" && detailTitle) {
      const topic = DEDUPED_POOL.find((t) => t.title === detailTitle);
      const lang = (topic?.lang ?? "en") as "en" | "uz";
      const s = await fetchWikiSummary(detailTitle, lang);
      if (!s || !s.extract || !isSafeText(s.title) || !isSafeText(s.extract)) {
        return new Response(JSON.stringify({ item: null }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const sections = await fetchWikiSections(detailTitle, lang);
      if (sections.length === 0) sections.push({ type: "paragraph", text: s.extract });
      const flatBody = sections
        .filter((sec) => sec.type === "paragraph")
        .map((sec: any) => sec.text)
        .join("\n\n");
      const glosses = await buildGlosses(supabase, flatBody);
      const item = {
        kind: "wiki" as const,
        id: `wiki:${detailTitle}`,
        title: s.title,
        image: s.thumbnail,
        summary: s.description,
        body: flatBody,
        sections,
        hashtags: topic?.tags ?? [],
        glosses,
        source_url: s.canonical,
        source_label: "Wikipedia",
        view_count: 0,
      };
      return new Response(JSON.stringify({ item }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1) Admin memes (filtered for safety)
    const { data: memes } = await supabase
      .from("memes")
      .select("id, title, image_url, caption, explanation, theme, glosses, view_count")
      .eq("is_published", true)
      .limit(40);

    const memeItems = (memes ?? [])
      .filter(
        (m: any) =>
          isSafeText(m.title) && isSafeText(m.caption) && isSafeText(m.explanation),
      )
      .map((m: any) => {
        const explanation = m.explanation || m.caption || "";
        const sections: Section[] = [];
        if (m.caption && m.caption !== explanation) {
          sections.push({ type: "paragraph", text: m.caption });
        }
        // split explanation into paragraphs by blank lines
        explanation
          .split(/\n{2,}/)
          .map((p: string) => p.trim())
          .filter(Boolean)
          .forEach((p: string) => sections.push({ type: "paragraph", text: p }));
        return {
          kind: "meme" as const,
          id: `meme:${m.id}`,
          title: m.title,
          image: m.image_url,
          summary: m.caption,
          body: explanation,
          sections,
          hashtags: ["#memes", `#${m.theme || "learn"}`],
          glosses: Array.isArray(m.glosses) ? m.glosses : [],
          source_url: null as string | null,
          source_label: "EduPath",
          view_count: m.view_count ?? 0,
        };
      });

    // 2) Wiki topics: filter by tag, shuffle by seed, fetch in parallel
    const filteredPool = tag
      ? DEDUPED_POOL.filter((t) => t.tags.some((x) => x.toLowerCase() === tag))
      : DEDUPED_POOL;
    const wikiTopics = shuffleSeeded(filteredPool, seed).slice(
      0,
      Math.min(filteredPool.length, limit + 6),
    );

    const wikiResults = await Promise.all(
      wikiTopics.map(async (t) => {
        const s = await fetchWikiSummary(t.title, t.lang ?? "en");
        if (!s || !s.extract) return null;
        if (
          !isSafeText(s.title) ||
          !isSafeText(s.extract) ||
          !isSafeText(s.description ?? "")
        ) {
          return null;
        }
        const sections = await fetchWikiSections(t.title, t.lang ?? "en");
        if (sections.length === 0) {
          // Fallback: at least render the summary
          sections.push({ type: "paragraph", text: s.extract });
        }
        // Build flat body from all paragraphs for vocab matching + previews
        const flatBody = sections
          .filter((sec) => sec.type === "paragraph")
          .map((sec: any) => sec.text)
          .join("\n\n");
        if (!isSafeText(flatBody)) return null;
        const glosses = await buildGlosses(supabase, flatBody);
        return {
          kind: "wiki" as const,
          id: `wiki:${t.title}`,
          title: s.title,
          image: s.thumbnail,
          summary: s.description,
          body: flatBody,
          sections,
          hashtags: t.tags,
          glosses,
          source_url: null,
          source_label: "Wikipedia",
          view_count: 0,
        };
      }),
    );

    const wikiItems = wikiResults.filter(Boolean) as any[];

    // 3) Interleave: ~1 meme per 3 wiki items
    const merged: any[] = [];
    const memeShuffled = shuffleSeeded(memeItems, seed);
    let mi = 0;
    let wi = 0;
    while (mi < memeShuffled.length || wi < wikiItems.length) {
      if (wi < wikiItems.length) merged.push(wikiItems[wi++]);
      if (wi < wikiItems.length) merged.push(wikiItems[wi++]);
      if (wi < wikiItems.length) merged.push(wikiItems[wi++]);
      if (mi < memeShuffled.length) merged.push(memeShuffled[mi++]);
    }

    const allTags = Array.from(new Set(merged.flatMap((it) => it.hashtags ?? []))).sort();

    return new Response(
      JSON.stringify({ items: merged.slice(0, limit), tags: allTags }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("[discover-feed] error", e);
    return new Response(
      JSON.stringify({
        error: e instanceof Error ? e.message : "feed error",
        items: [],
        tags: [],
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
