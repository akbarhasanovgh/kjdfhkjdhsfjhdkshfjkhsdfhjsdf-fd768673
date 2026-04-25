// flashcardEmoji — lightweight emoji fallback for vocabulary flashcards.
//
// Used when the image edge function returns `null` (no Wikipedia hit and AI
// generation is not allowed, i.e. user-added words in "Mening so'zlarim").
//
// Strategy: scan the word's term, definition, and example for keywords from a
// curated keyword→emoji map. Pick the highest-priority match. If nothing
// matches, return `null` and the UI shows pure text — never an arbitrary or
// unrelated emoji. The map is intentionally biased toward concrete, unambiguous
// concepts: abstract/legal/political concepts intentionally have no emoji
// rather than a misleading one.

export interface EmojiContext {
  term?: string | null;
  definition?: string | null;
  example?: string | null;
  partOfSpeech?: string | null;
}

// Each entry is [emoji, keyword regex]. The first match wins. Order matters:
// put more specific keywords before generic ones.
//
// Rules for adding entries:
//   - Only add an emoji if it visually represents the concept clearly.
//   - Skip emojis that could be misinterpreted (e.g. no flags, no
//     religious/political symbols, no faces of real people).
//   - Use word-boundaries to avoid false matches inside longer words.
const EMOJI_MAP: Array<[string, RegExp]> = [
  // --- Nature & weather ---
  ["🌳", /\b(tree|forest|woodland|oak|pine|birch|maple)\b/i],
  ["🌲", /\b(evergreen|conifer|spruce|fir)\b/i],
  ["🌿", /\b(plant|herb|leaf|leaves|foliage|botan)\b/i],
  ["🌹", /\b(rose|flower|blossom|bloom|petal|floral)\b/i],
  ["🌻", /\b(sunflower)\b/i],
  ["🌵", /\b(cactus|desert plant|succulent)\b/i],
  ["🍂", /\b(autumn|fall|wither|wilt)\b/i],
  ["🌱", /\b(seed|sprout|seedling|sapling|germinat)\b/i],
  ["🌊", /\b(ocean|sea|wave|tide|surf|maritime|nautical)\b/i],
  ["🏞️", /\b(landscape|valley|countryside|scener|vista|panoram)\b/i],
  ["🏔️", /\b(mountain|peak|summit|alp|himalaya|everest)\b/i],
  ["🌋", /\b(volcano|eruption|lava|magma|crater)\b/i],
  ["🏜️", /\b(desert|dune|arid|sahara)\b/i],
  ["🏝️", /\b(island|tropical|beach|shore|coast)\b/i],
  ["☀️", /\b(sun|solar|sunny|sunlight|daylight)\b/i],
  ["🌙", /\b(moon|lunar|crescent|moonlight)\b/i],
  ["⭐", /\b(star|stellar|cosmic)\b/i],
  ["🌟", /\b(shine|sparkle|brilliant|radiance|gleam|glitter)\b/i],
  ["☁️", /\b(cloud|cloudy|overcast)\b/i],
  ["🌧️", /\b(rain|shower|drizzle|precipitation|downpour)\b/i],
  ["⛈️", /\b(storm|thunder|tempest|squall)\b/i],
  ["⚡", /\b(lightning|electric|electricity|voltage|spark)\b/i],
  ["❄️", /\b(snow|ice|frost|winter|cold|freezing|chill|arctic)\b/i],
  ["🌫️", /\b(fog|mist|haze|misty|foggy)\b/i],
  ["🌈", /\b(rainbow|spectrum|prism)\b/i],
  ["🔥", /\b(fire|flame|burn|blaze|ignite|inferno|combust)\b/i],
  ["💧", /\b(water|drop|liquid|fluid|moist|hydrat|aqueous)\b/i],

  // --- Animals ---
  ["🐶", /\b(dog|puppy|canine|hound)\b/i],
  ["🐱", /\b(cat|kitten|feline)\b/i],
  ["🐎", /\b(horse|equine|stallion|mare|pony)\b/i],
  ["🐄", /\b(cow|cattle|bovine|bull|ox)\b/i],
  ["🐑", /\b(sheep|lamb|ewe)\b/i],
  ["🐐", /\b(goat)\b/i],
  ["🐖", /\b(pig|swine|hog|sow)\b/i],
  ["🐔", /\b(chicken|hen|rooster|fowl|poultry)\b/i],
  ["🦅", /\b(eagle|hawk|falcon|raptor)\b/i],
  ["🦉", /\b(owl)\b/i],
  ["🐦", /\b(bird|avian|sparrow|robin|finch)\b/i],
  ["🐟", /\b(fish|aquatic|salmon|trout|cod)\b/i],
  ["🐬", /\b(dolphin|porpoise)\b/i],
  ["🐳", /\b(whale|orca|cetacean)\b/i],
  ["🦈", /\b(shark)\b/i],
  ["🐢", /\b(turtle|tortoise)\b/i],
  ["🐍", /\b(snake|serpent|cobra|python|viper)\b/i],
  ["🦁", /\b(lion|lioness)\b/i],
  ["🐯", /\b(tiger|tigress)\b/i],
  ["🐺", /\b(wolf|wolves|lupine)\b/i],
  ["🦊", /\b(fox|vixen)\b/i],
  ["🐻", /\b(bear|grizzly)\b/i],
  ["🐼", /\b(panda)\b/i],
  ["🐘", /\b(elephant)\b/i],
  ["🦒", /\b(giraffe)\b/i],
  ["🦓", /\b(zebra)\b/i],
  ["🐒", /\b(monkey|ape|chimp|primate)\b/i],
  ["🐝", /\b(bee|honeybee|wasp|hornet)\b/i],
  ["🦋", /\b(butterfly|moth)\b/i],
  ["🕷️", /\b(spider|arachnid)\b/i],
  ["🐜", /\b(ant|insect)\b/i],

  // --- Food & drink ---
  ["🍎", /\b(apple)\b/i],
  ["🍌", /\b(banana)\b/i],
  ["🍇", /\b(grape|vineyard)\b/i],
  ["🍊", /\b(orange fruit|citrus|tangerine)\b/i],
  ["🍓", /\b(strawberry|berry|berries)\b/i],
  ["🍒", /\b(cherry|cherries)\b/i],
  ["🍉", /\b(watermelon|melon)\b/i],
  ["🍞", /\b(bread|loaf|bakery|baker)\b/i],
  ["🍚", /\b(rice|grain|cereal)\b/i],
  ["🍝", /\b(pasta|spaghetti|noodle)\b/i],
  ["🥗", /\b(salad|vegetable|veggie|greens)\b/i],
  ["🍰", /\b(cake|dessert|pastry|sweet treat)\b/i],
  ["🍫", /\b(chocolate|cocoa)\b/i],
  ["🍯", /\b(honey)\b/i],
  ["☕", /\b(coffee|espresso|cappuccino|latte|caffeine)\b/i],
  ["🍵", /\b(tea|brew)\b/i],
  ["🥛", /\b(milk|dairy)\b/i],
  ["🍷", /\b(wine|vintage|vineyard)\b/i],
  ["🍴", /\b(meal|dining|cuisine|gastronom|culinary)\b/i],

  // --- Buildings & places ---
  ["🏠", /\b(house|home|residence|dwelling|abode|household)\b/i],
  ["🏢", /\b(office|building|skyscraper|corporate)\b/i],
  ["🏛️", /\b(institution|museum|monument|classical|antiquity|column)\b/i],
  ["🏥", /\b(hospital|clinic|medical center)\b/i],
  ["🏫", /\b(school|university|college|campus|academy|academic)\b/i],
  ["📚", /\b(library|book|literature|literary|read)\b/i],
  ["🏰", /\b(castle|fortress|palace|citadel|stronghold)\b/i],
  ["⛺", /\b(tent|camp|camping|shelter)\b/i],
  ["🌉", /\b(bridge|viaduct|overpass)\b/i],
  ["🏗️", /\b(construction|build|construct|infrastructure)\b/i],
  ["🏭", /\b(factory|industrial|manufactur|plant)\b/i],
  ["🛣️", /\b(road|highway|street|avenue|lane|pavement)\b/i],

  // --- Transport ---
  ["🚗", /\b(car|automobile|vehicle|sedan)\b/i],
  ["🚲", /\b(bicycle|bike|cycling|cyclist)\b/i],
  ["✈️", /\b(plane|airplane|aircraft|aviation|flight|flying|aviator)\b/i],
  ["🚂", /\b(train|locomotive|rail|railway)\b/i],
  ["🚢", /\b(ship|vessel|boat|cruise|naval|nautical)\b/i],
  ["🚀", /\b(rocket|spacecraft|launch|space travel)\b/i],

  // --- Tools, science & tech ---
  ["🔬", /\b(microscope|biolog|specimen|laboratory|scientific)\b/i],
  ["🧪", /\b(experiment|chemical|chemistry|reagent|compound|reaction)\b/i],
  ["🧬", /\b(dna|genetic|gene|chromosome|hereditar)\b/i],
  ["🔭", /\b(telescope|astronom|observator)\b/i],
  ["⚗️", /\b(distill|alchemy|alchemist)\b/i],
  ["🧲", /\b(magnet|magnetic|attraction force)\b/i],
  ["🔋", /\b(battery|charge|power source)\b/i],
  ["💡", /\b(idea|insight|innovat|inventive|imagin|brainstorm|illuminat|invention)\b/i],
  ["🔧", /\b(tool|wrench|repair|fix|maintenance|mechanic)\b/i],
  ["🔨", /\b(hammer|nail|carpentr)\b/i],
  ["⚙️", /\b(gear|mechanism|machinery|engineer|cog)\b/i],
  ["📐", /\b(geometry|angle|measure|architect)\b/i],
  ["🧮", /\b(calculate|arithmetic|abacus|computation)\b/i],
  ["⏰", /\b(time|clock|hour|schedule|punctual|timely)\b/i],
  ["⌛", /\b(deadline|elapse|duration|hourglass|patience)\b/i],
  ["🗓️", /\b(calendar|date|appointment|month|week|annual)\b/i],
  ["💻", /\b(computer|laptop|software|coding|program|digital)\b/i],
  ["📱", /\b(phone|smartphone|mobile|cellular)\b/i],
  ["📷", /\b(camera|photograph|photo|picture)\b/i],
  ["🎥", /\b(film|movie|cinema|video|footage)\b/i],
  ["🎤", /\b(microphone|sing|vocal|karaoke|broadcast)\b/i],
  ["🎵", /\b(music|melody|song|tune|musical|harmon|rhythm|sonic)\b/i],
  ["🎨", /\b(art|paint|artist|canvas|drawing|sketch|creative work)\b/i],
  ["🎭", /\b(drama|theater|theatre|theatrical|act|actor|performance)\b/i],
  ["📖", /\b(novel|story|narrative|chapter|prose|fiction)\b/i],
  ["📝", /\b(write|writing|note|essay|compose|draft|author|manuscript)\b/i],
  ["✏️", /\b(pencil|sketch|jot)\b/i],
  ["✒️", /\b(pen|signature|sign|inscribe|calligraph)\b/i],
  ["📰", /\b(newspaper|news|journalism|headline|press|article)\b/i],
  ["📊", /\b(chart|graph|statistic|data|analytics|metric)\b/i],
  ["📈", /\b(growth|increase|rise|surge|ascend|upward|gain|profit)\b/i],
  ["📉", /\b(decline|decrease|drop|fall|plummet|slump|loss|recess)\b/i],
  ["💰", /\b(money|wealth|cash|fortune|rich|prosper|finance|monetary)\b/i],
  ["💸", /\b(spend|expense|expenditure|payment|cost|disburse)\b/i],
  ["🏦", /\b(bank|deposit|loan|mortgage|credit institution)\b/i],
  ["💳", /\b(card|credit|debit|transaction)\b/i],
  ["🛒", /\b(shop|shopping|purchase|buy|consumer|retail|cart)\b/i],
  ["🎁", /\b(gift|present|reward|prize|bonus)\b/i],
  ["🏆", /\b(trophy|champion|winner|victory|triumph|accolade|laurel)\b/i],
  ["🥇", /\b(medal|first place|gold|laureate)\b/i],
  ["🎯", /\b(target|aim|goal|objective|focus|precise)\b/i],
  ["🧭", /\b(compass|navigate|direction|orient|bearing)\b/i],
  ["🗺️", /\b(map|geography|terrain|cartograph|atlas)\b/i],
  ["🔑", /\b(key|access|unlock|crucial|essential|pivotal)\b/i],
  ["🔒", /\b(lock|secure|safety|protect|shield|guard)\b/i],
  ["🛡️", /\b(defend|defense|defence|shield|safeguard)\b/i],

  // --- Emotion / abstract concepts (only the truly universal ones) ---
  ["❤️", /\b(love|affection|adore|romance|passion|devotion)\b/i],
  ["💔", /\b(heartbreak|grief|sorrow|despair|anguish)\b/i],
  ["😀", /\b(happy|happiness|joy|joyful|cheerful|delight|glee|elated)\b/i],
  ["😢", /\b(sad|sadness|melanchol|sorrowful|tear|weep|mourn)\b/i],
  ["😠", /\b(angry|anger|furious|rage|wrath|irate|indignant)\b/i],
  ["😨", /\b(fear|afraid|scared|frighten|terrified|dread|panic)\b/i],
  ["🤔", /\b(think|thought|ponder|contemplate|consider|reflect|wonder|deliberate)\b/i],
  ["🤝", /\b(agree|agreement|deal|partnership|collaborat|cooperat|alliance|accord)\b/i],
  ["👋", /\b(greet|greeting|farewell|goodbye|hello|salute)\b/i],
  ["👂", /\b(listen|hear|hearing|audible|acoustic|aural)\b/i],
  ["👁️", /\b(see|sight|vision|observe|witness|spectator|view|gaze)\b/i],
  ["🦶", /\b(walk|step|stride|footprint|pedestrian)\b/i],
  ["🏃", /\b(run|running|sprint|jog|race|hurry|haste|swift)\b/i],
  ["💪", /\b(strong|strength|muscle|powerful|might|robust|vigor|sturdy)\b/i],
  ["🧠", /\b(brain|mind|mental|cognitive|intellect|cerebral|memory)\b/i],
  ["💤", /\b(sleep|asleep|slumber|nap|drowsy|doze|rest)\b/i],
  ["🗣️", /\b(speak|speech|talk|talking|verbal|orator|articulate|utter)\b/i],
  ["🤐", /\b(silent|silence|quiet|hush|mute|reticent)\b/i],
  ["🙏", /\b(thank|gratitude|grateful|appreciate|please|request|implore|beseech)\b/i],

  // --- Misc concrete ---
  ["⏳", /\b(wait|patient|patience|endure|enduring|persist|persever|prolong|linger)\b/i],
  ["🌍", /\b(world|global|earth|planet|international|universal|worldwide)\b/i],
  ["🚪", /\b(door|gate|entrance|exit|threshold|portal)\b/i],
  ["🪞", /\b(mirror|reflect|reflection)\b/i],
  ["🧱", /\b(brick|wall|barrier|obstacle|hindrance|impediment)\b/i],
  ["🗑️", /\b(trash|garbage|waste|discard|refuse|rubbish|dispose)\b/i],
  ["🧹", /\b(clean|sweep|tidy|sanitize|purge)\b/i],
  ["🧊", /\b(cube|frozen|chilled)\b/i],
  ["🪨", /\b(rock|stone|boulder|pebble|mineral)\b/i],
  ["⚖️", /\b(balance|equilibrium|equity|justice|fair|fairness|impartial)\b/i],
  ["📏", /\b(rule|standard|norm|criterion|principle|guideline|measure)\b/i],
  ["🧩", /\b(puzzle|piece|fragment|component|element|complex problem)\b/i],
  ["🎲", /\b(chance|random|gamble|fortune|luck|fate|dice)\b/i],
  ["🚦", /\b(signal|warning|caution|alert|notify)\b/i],
  ["🔔", /\b(bell|ring|announce|alert|herald|notification)\b/i],
  ["📣", /\b(announce|proclaim|declare|broadcast|publicize|herald)\b/i],
  ["💬", /\b(conversation|dialogue|discuss|comment|remark|message|exchange views)\b/i],
  ["✉️", /\b(letter|mail|envelope|correspondence|missive|postal)\b/i],
  ["📦", /\b(box|package|parcel|container|cargo|shipment)\b/i],
  ["🎒", /\b(backpack|bag|luggage|baggage)\b/i],
  ["👕", /\b(shirt|clothing|garment|apparel|attire|wardrobe)\b/i],
  ["👟", /\b(shoe|footwear|sneaker)\b/i],
  ["👑", /\b(crown|royal|royalty|sovereign|regal|monarchic)\b/i],
  ["💎", /\b(gem|jewel|diamond|treasure|precious|gemstone)\b/i],
  ["🪙", /\b(coin|currency|tender)\b/i],
  ["📜", /\b(scroll|document|certificate|decree|edict|charter|manuscript|parchment)\b/i],
];

// ---------------------------------------------------------------------------
// Blacklist: categories where any emoji is likely to be misleading, offensive,
// or politically/religiously charged. If the term/definition/example hits any
// of these patterns, we return `null` immediately and let the UI fall back to
// text-only — even if a keyword in EMOJI_MAP would otherwise match.
// ---------------------------------------------------------------------------
const BLACKLIST_PATTERNS: RegExp[] = [
  // Religion & spirituality
  /\b(religion|religious|faith|belief system|theolog|sacred|holy|divine|deity|deities|god|gods|goddess|prophet|prophecy|scripture|bible|biblical|quran|qur'?an|koran|torah|gospel|psalm|hadith|sunnah|sermon|prayer|pray|worship|congregation|parish|priest|pastor|imam|rabbi|monk|nun|clergy|saint|messiah|christ|jesus|allah|yahweh|buddha|muhammad|krishna|hindu|hinduism|christian|christianit|catholic|protestant|orthodox|muslim|islam|islamic|jew|jewish|judaism|buddhis|sikh|atheis|agnostic|spiritual|soul|afterlife|heaven|hell|paradise|salvation|sin|sinful|repent|baptism|crucifix|resurrection|reincarnation|karma|dharma|jihad|sharia|halal|haram|kosher|ramadan|easter|christmas|hanukkah|diwali|temple|church|mosque|synagogue|cathedral|chapel|shrine|altar|pilgrim|pilgrimage)\b/i,

  // Politics, ideology & government factions
  /\b(politic|political|politician|ideolog|partisan|election|elector|candidate|campaign|vote|voter|voting|ballot|democrat|republican|liberal|conservative|leftist|rightist|left-wing|right-wing|socialis|communis|capitalis|fascis|nazi|marxis|libertarian|nationalis|populis|anarchis|regime|dictator|tyrant|authoritarian|totalitarian|monarch|monarchy|parliament|congress|senate|president|prime minister|chancellor|governor|mayor|diplomat|diplomacy|treaty|sanction|embargo|protest|protester|revolution|revolt|uprising|coup|insurgent|insurrection|propaganda|lobby|lobbyist|activist|activism)\b/i,

  // Real people, ethnicities & nationalities (avoid stereotyping)
  /\b(ethnic|ethnicity|race|racial|racism|racist|nationality|tribe|tribal|indigenous|aborigin|caucasian|african|asian|european|hispanic|latino|latina|arab|slavic|jewish people|gypsy|roma|kurd|uyghur|palestinian|israeli|ukrainian|russian people|chinese people|american people|celebrity|famous person|historical figure)\b/i,

  // Weapons, violence, terrorism, war crimes
  /\b(weapon|firearm|gun|pistol|rifle|shotgun|machine gun|bullet|ammunition|grenade|bomb|explosive|missile|warhead|nuclear weapon|chemical weapon|biological weapon|knife attack|stab|shoot|shooting|massacre|genocide|holocaust|terror|terrorist|terrorism|extremis|militant|insurgent attack|hostage|kidnap|assassinat|execut|torture|war crime|atrocit)\b/i,

  // NSFW / sexual content
  /\b(sex|sexual|sexuality|erotic|porn|pornograph|nude|nudity|naked|intimate|intimacy|orgasm|fetish|kink|seduc|aroused|arousal|genital|breast|penis|vagina|prostitut|brothel|strip club|lust|lewd|obscene)\b/i,

  // Drugs & substance abuse
  /\b(drug|narcotic|cocaine|heroin|meth|methamphetamine|opioid|opiate|fentanyl|marijuana|cannabis|weed|hashish|lsd|ecstasy|mdma|crack|addict|addiction|overdose|substance abuse|junkie)\b/i,

  // Gore, suicide, self-harm
  /\b(gore|gory|blood|bloody|corpse|cadaver|mutilat|dismember|decapitat|suicide|self-harm|self harm|cutting oneself|hang oneself)\b/i,

  // Slurs & hate speech markers
  /\b(slur|hate speech|bigot|xenophob|homophob|transphob|antisemit|islamophob|supremacist)\b/i,
];

/**
 * Returns true if the text touches any blacklisted ambiguous category and
 * should therefore never be decorated with an emoji.
 */
function isBlacklisted(text: string): boolean {
  return BLACKLIST_PATTERNS.some((p) => p.test(text));
}

// Confidence scoring: a match in the term itself is the strongest signal,
// then the definition, then the example. We require a minimum score before
// surfacing an emoji — otherwise the slot collapses to text-only.
const SCORE_TERM = 3;
const SCORE_DEFINITION = 2;
const SCORE_EXAMPLE = 1;
const MIN_CONFIDENCE = 3; // must match in term, OR match in BOTH definition + example

/**
 * Pick the best emoji for the given flashcard context, or `null` if no
 * keyword matches confidently. Never returns a "filler" emoji and never
 * returns symbols for blacklisted ambiguous categories.
 */
export function resolveFlashcardEmoji(ctx: EmojiContext): string | null {
  const term = (ctx.term ?? "").toLowerCase();
  const definition = (ctx.definition ?? "").toLowerCase();
  const example = (ctx.example ?? "").toLowerCase();
  const combined = `${term} ${definition} ${example}`.trim();

  if (!combined) return null;

  // Hard block: ambiguous / sensitive categories never get an emoji.
  if (isBlacklisted(combined)) return null;

  let bestEmoji: string | null = null;
  let bestScore = 0;

  for (const [emoji, regex] of EMOJI_MAP) {
    let score = 0;
    if (term && regex.test(term)) score += SCORE_TERM;
    if (definition && regex.test(definition)) score += SCORE_DEFINITION;
    if (example && regex.test(example)) score += SCORE_EXAMPLE;

    if (score > bestScore) {
      bestScore = score;
      bestEmoji = emoji;
    }
  }

  if (bestScore < MIN_CONFIDENCE) return null;
  return bestEmoji;
}
