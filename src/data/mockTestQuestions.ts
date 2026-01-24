// SAT, TOEFL, and IELTS mock test questions based on official practice materials

export interface TestQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
  passage?: string;
}

export interface TestSection {
  name: string;
  timeLimit: number; // in seconds
  questions: TestQuestion[];
}

export interface MockTest {
  type: 'sat' | 'toefl' | 'ielts';
  name: string;
  description: string;
  sections: TestSection[];
  totalTime: number; // in minutes
}

// SAT Reading & Writing Mini Test
export const satTest: MockTest = {
  type: 'sat',
  name: 'SAT Practice Test',
  description: 'A mini SAT practice covering Reading & Writing and Math sections',
  totalTime: 30,
  sections: [
    {
      name: 'Reading & Writing',
      timeLimit: 900, // 15 minutes
      questions: [
        {
          id: 'sat-rw-1',
          passage: `The human brain, despite being only about 2% of total body weight, consumes approximately 20% of the body's energy. This high metabolic demand is necessary to support the complex neural activities that enable thought, emotion, and behavior. Recent research has shown that the brain's energy consumption remains relatively constant whether we are solving complex problems or simply daydreaming.`,
          question: 'Based on the passage, which statement best describes the brain\'s energy consumption?',
          options: [
            'It varies significantly based on mental activity',
            'It is proportionally low compared to other organs',
            'It remains fairly stable regardless of the type of mental activity',
            'It decreases when a person is at rest'
          ],
          correctAnswer: 2,
          explanation: 'The passage states that energy consumption "remains relatively constant" regardless of activity type.'
        },
        {
          id: 'sat-rw-2',
          passage: `Maya Angelou's "I Know Why the Caged Bird Sings" explores themes of identity, family, and racism through the lens of her childhood experiences. The autobiography is notable for its _____ portrayal of life in the segregated American South.`,
          question: 'Which choice completes the text with the most logical and precise word?',
          options: ['candid', 'anonymous', 'secretive', 'fictional'],
          correctAnswer: 0,
          explanation: 'Candid means honest and straightforward, which fits an autobiography describing real experiences.'
        },
        {
          id: 'sat-rw-3',
          question: 'Select the sentence that best maintains a formal, academic tone.',
          options: [
            'Scientists totally figured out why the dinosaurs died off.',
            'The extinction of dinosaurs has been definitively attributed to an asteroid impact.',
            'Dinosaurs got wiped out because this huge rock hit Earth.',
            'Everyone knows the dinosaurs were killed by a space rock.'
          ],
          correctAnswer: 1,
          explanation: 'Option B uses formal academic language appropriate for scientific writing.'
        },
        {
          id: 'sat-rw-4',
          passage: `The Renaissance, which began in Italy in the 14th century, marked a period of renewed interest in classical art, literature, and learning. Artists like Leonardo da Vinci and Michelangelo created works that continue to influence art today. The movement gradually spread throughout Europe, _____ profound changes in philosophy, science, and politics.`,
          question: 'Which choice completes the text so that it conforms to the conventions of Standard English?',
          options: ['bringing', 'brought', 'to bring', 'having brought'],
          correctAnswer: 0,
          explanation: 'The present participle "bringing" correctly modifies the preceding clause.'
        },
        {
          id: 'sat-rw-5',
          passage: `Ocean acidification, caused by increased absorption of carbon dioxide, threatens marine ecosystems worldwide. Coral reefs, which support approximately 25% of all marine species, are particularly vulnerable. As ocean pH decreases, corals struggle to build their calcium carbonate skeletons, leading to weakened reef structures.`,
          question: 'Which statement is best supported by the passage?',
          options: [
            'All marine species will become extinct due to ocean acidification',
            'Coral reefs play a significant role in supporting marine biodiversity',
            'Ocean acidification has no effect on coral growth',
            'Carbon dioxide absorption by oceans is decreasing'
          ],
          correctAnswer: 1,
          explanation: 'The passage explicitly states that coral reefs "support approximately 25% of all marine species."'
        }
      ]
    },
    {
      name: 'Math',
      timeLimit: 900, // 15 minutes
      questions: [
        {
          id: 'sat-math-1',
          question: 'If 3x + 7 = 22, what is the value of x?',
          options: ['3', '5', '7', '15'],
          correctAnswer: 1,
          explanation: '3x + 7 = 22 → 3x = 15 → x = 5'
        },
        {
          id: 'sat-math-2',
          question: 'A car travels at 60 miles per hour. How many miles will it travel in 2.5 hours?',
          options: ['120', '140', '150', '180'],
          correctAnswer: 2,
          explanation: 'Distance = Speed × Time = 60 × 2.5 = 150 miles'
        },
        {
          id: 'sat-math-3',
          question: 'What is the area of a circle with radius 4?',
          options: ['8π', '12π', '16π', '32π'],
          correctAnswer: 2,
          explanation: 'Area = πr² = π(4)² = 16π'
        },
        {
          id: 'sat-math-4',
          question: 'If the ratio of boys to girls in a class is 3:5, and there are 24 students total, how many girls are there?',
          options: ['9', '12', '15', '18'],
          correctAnswer: 2,
          explanation: 'Total parts = 3 + 5 = 8. Each part = 24/8 = 3. Girls = 5 × 3 = 15'
        },
        {
          id: 'sat-math-5',
          question: 'Solve for x: 2(x - 3) = 4x + 2',
          options: ['-8', '-4', '-2', '4'],
          correctAnswer: 1,
          explanation: '2x - 6 = 4x + 2 → -8 = 2x → x = -4'
        }
      ]
    }
  ]
};

// TOEFL Reading & Listening Mini Test
export const toeflTest: MockTest = {
  type: 'toefl',
  name: 'TOEFL iBT Practice Test',
  description: 'Practice TOEFL reading comprehension and vocabulary',
  totalTime: 25,
  sections: [
    {
      name: 'Reading',
      timeLimit: 900, // 15 minutes
      questions: [
        {
          id: 'toefl-r-1',
          passage: `The Industrial Revolution, which began in Britain in the late 18th century, transformed societies from agrarian economies to industrial powerhouses. The development of steam power, mechanized textile production, and iron manufacturing created unprecedented economic growth. However, this rapid industrialization also led to significant social challenges, including urban overcrowding, poor working conditions, and child labor.`,
          question: 'What is the main purpose of this passage?',
          options: [
            'To criticize the Industrial Revolution',
            'To describe both positive and negative aspects of industrialization',
            'To explain how to build steam engines',
            'To compare British and American industries'
          ],
          correctAnswer: 1,
          explanation: 'The passage presents both economic growth ("unprecedented economic growth") and social challenges.'
        },
        {
          id: 'toefl-r-2',
          passage: `Photosynthesis is the process by which plants convert light energy into chemical energy. During this process, plants absorb carbon dioxide from the air and water from the soil. Using chlorophyll, a green pigment in their leaves, plants transform these simple substances into glucose and oxygen. The glucose provides energy for the plant's growth and metabolism.`,
          question: 'According to the passage, what role does chlorophyll play in photosynthesis?',
          options: [
            'It absorbs water from the soil',
            'It releases carbon dioxide',
            'It helps transform CO2 and water into glucose and oxygen',
            'It stores glucose for later use'
          ],
          correctAnswer: 2,
          explanation: 'The passage states that "Using chlorophyll... plants transform these simple substances into glucose and oxygen."'
        },
        {
          id: 'toefl-r-3',
          question: 'The word "unprecedented" in line 2 is closest in meaning to:',
          options: ['predictable', 'never before seen', 'gradual', 'temporary'],
          correctAnswer: 1,
          explanation: '"Unprecedented" means never having happened or existed before.'
        },
        {
          id: 'toefl-r-4',
          passage: `Migration is a phenomenon observed across many species, from birds to whales to butterflies. These journeys, often covering thousands of miles, are typically driven by the search for food, suitable breeding grounds, or more favorable climates. Scientists continue to study how animals navigate these incredible distances, with recent research suggesting that some species use Earth's magnetic field as a compass.`,
          question: 'Which of the following can be inferred from the passage?',
          options: [
            'All animals migrate for the same reasons',
            'Migration only occurs in warm climates',
            'Scientists have not yet fully understood animal navigation',
            'Magnetic fields harm migrating animals'
          ],
          correctAnswer: 2,
          explanation: 'The phrase "Scientists continue to study" suggests the field is still being researched and not fully understood.'
        },
        {
          id: 'toefl-r-5',
          question: 'Which sentence best summarizes the relationship between plants and photosynthesis?',
          options: [
            'Plants only need sunlight to survive',
            'Photosynthesis allows plants to create their own food using light, water, and CO2',
            'Chlorophyll is the only important part of a plant',
            'Plants cannot grow without glucose from external sources'
          ],
          correctAnswer: 1,
          explanation: 'This option accurately summarizes the photosynthesis process described in the passage.'
        }
      ]
    },
    {
      name: 'Vocabulary in Context',
      timeLimit: 600, // 10 minutes
      questions: [
        {
          id: 'toefl-v-1',
          question: 'The scientist\'s findings were _____; no one had ever discovered such a phenomenon.',
          options: ['common', 'groundbreaking', 'ordinary', 'expected'],
          correctAnswer: 1,
          explanation: '"Groundbreaking" means pioneering or innovative, fitting the context of a unique discovery.'
        },
        {
          id: 'toefl-v-2',
          question: 'Despite the _____ evidence, the jury could not reach a unanimous verdict.',
          options: ['lacking', 'overwhelming', 'minimal', 'absent'],
          correctAnswer: 1,
          explanation: '"Despite overwhelming evidence" creates a contrast with the inability to reach a verdict.'
        },
        {
          id: 'toefl-v-3',
          question: 'The professor\'s explanation was so _____ that even beginners could understand it.',
          options: ['complicated', 'ambiguous', 'lucid', 'vague'],
          correctAnswer: 2,
          explanation: '"Lucid" means clear and easy to understand.'
        },
        {
          id: 'toefl-v-4',
          question: 'The company decided to _____ its operations in Asia to cut costs.',
          options: ['expand', 'consolidate', 'multiply', 'diversify'],
          correctAnswer: 1,
          explanation: '"Consolidate" means to combine or streamline, often to reduce costs.'
        },
        {
          id: 'toefl-v-5',
          question: 'Her _____ behavior at the meeting surprised everyone who knew her shy personality.',
          options: ['reserved', 'timid', 'assertive', 'withdrawn'],
          correctAnswer: 2,
          explanation: '"Assertive" contrasts with "shy personality," creating the surprise mentioned.'
        }
      ]
    }
  ]
};

// IELTS Reading Mini Test
export const ieltsTest: MockTest = {
  type: 'ielts',
  name: 'IELTS Academic Practice Test',
  description: 'Practice IELTS reading comprehension and vocabulary',
  totalTime: 30,
  sections: [
    {
      name: 'Reading Passage 1',
      timeLimit: 900, // 15 minutes
      questions: [
        {
          id: 'ielts-r1-1',
          passage: `The concept of sustainable development emerged in the 1980s as a response to growing environmental concerns. The Brundtland Report, published in 1987, defined sustainable development as "development that meets the needs of the present without compromising the ability of future generations to meet their own needs." This definition emphasizes the balance between economic growth, environmental protection, and social equity.`,
          question: 'When did the concept of sustainable development first emerge?',
          options: ['1970s', '1980s', '1987', '1990s'],
          correctAnswer: 1,
          explanation: 'The passage states that sustainable development "emerged in the 1980s."'
        },
        {
          id: 'ielts-r1-2',
          question: 'According to the Brundtland Report, sustainable development involves:',
          options: [
            'Only environmental protection',
            'Only economic growth',
            'Balancing present needs with future generations\' ability to meet their needs',
            'Ignoring social equity'
          ],
          correctAnswer: 2,
          explanation: 'The definition specifically mentions meeting present needs "without compromising" future generations.'
        },
        {
          id: 'ielts-r1-3',
          passage: `Climate change poses significant challenges to global food security. Rising temperatures, changing precipitation patterns, and increased frequency of extreme weather events threaten crop yields worldwide. Agricultural scientists are developing climate-resilient crop varieties and promoting sustainable farming practices to address these challenges.`,
          question: 'What are scientists doing to address climate change\'s impact on agriculture?',
          options: [
            'Ignoring the problem',
            'Developing climate-resilient crops and promoting sustainable practices',
            'Abandoning traditional farming',
            'Only focusing on temperature control'
          ],
          correctAnswer: 1,
          explanation: 'The passage explicitly mentions "developing climate-resilient crop varieties and promoting sustainable farming practices."'
        },
        {
          id: 'ielts-r1-4',
          question: 'The word "compromise" in the Brundtland definition most nearly means:',
          options: ['enhance', 'weaken or damage', 'support', 'maintain'],
          correctAnswer: 1,
          explanation: 'In this context, "compromise" means to weaken or damage future generations\' abilities.'
        },
        {
          id: 'ielts-r1-5',
          passage: `Renewable energy sources, including solar, wind, and hydroelectric power, have seen remarkable growth in recent decades. In 2020, renewable energy accounted for nearly 30% of global electricity generation. Many countries have set ambitious targets to transition to 100% renewable energy by 2050, though challenges remain in terms of energy storage and grid infrastructure.`,
          question: 'What percentage of global electricity came from renewable sources in 2020?',
          options: ['About 10%', 'About 20%', 'Nearly 30%', 'Over 50%'],
          correctAnswer: 2,
          explanation: 'The passage states "renewable energy accounted for nearly 30% of global electricity generation."'
        }
      ]
    },
    {
      name: 'Reading Passage 2',
      timeLimit: 900, // 15 minutes
      questions: [
        {
          id: 'ielts-r2-1',
          passage: `The Great Barrier Reef, located off the coast of Queensland, Australia, is the world's largest coral reef system. Stretching over 2,300 kilometers, it is home to thousands of species of fish, mollusks, and other marine life. However, rising ocean temperatures and acidification have caused significant coral bleaching events, threatening the reef's biodiversity and the tourism industry that depends on it.`,
          question: 'Where is the Great Barrier Reef located?',
          options: ['New Zealand', 'Indonesia', 'Queensland, Australia', 'Fiji'],
          correctAnswer: 2,
          explanation: 'The passage clearly states it is "located off the coast of Queensland, Australia."'
        },
        {
          id: 'ielts-r2-2',
          question: 'What is causing damage to the Great Barrier Reef according to the passage?',
          options: [
            'Fishing activities only',
            'Rising ocean temperatures and acidification',
            'Lack of marine life',
            'Too many tourists'
          ],
          correctAnswer: 1,
          explanation: 'The passage mentions "rising ocean temperatures and acidification" as causes of coral bleaching.'
        },
        {
          id: 'ielts-r2-3',
          passage: `Artificial intelligence (AI) is transforming various industries, from healthcare to finance to transportation. Machine learning algorithms can analyze vast amounts of data to identify patterns and make predictions that would be impossible for humans to detect. While AI offers tremendous opportunities for innovation, it also raises ethical concerns about privacy, job displacement, and algorithmic bias.`,
          question: 'Which of the following is NOT mentioned as a concern about AI?',
          options: ['Privacy issues', 'Job displacement', 'Algorithmic bias', 'Cost of implementation'],
          correctAnswer: 3,
          explanation: 'The passage mentions privacy, job displacement, and algorithmic bias, but not cost.'
        },
        {
          id: 'ielts-r2-4',
          question: 'The phrase "vast amounts" in the passage is closest in meaning to:',
          options: ['small quantities', 'enormous quantities', 'average quantities', 'insufficient quantities'],
          correctAnswer: 1,
          explanation: '"Vast" means extremely large or great in amount.'
        },
        {
          id: 'ielts-r2-5',
          passage: `The gig economy, characterized by short-term contracts and freelance work, has grown significantly with the rise of digital platforms. Workers in this sector enjoy flexibility and autonomy but often lack traditional employment benefits such as health insurance, paid leave, and retirement contributions. Policymakers around the world are grappling with how to regulate this emerging form of work.`,
          question: 'What is a main drawback of gig economy work mentioned in the passage?',
          options: [
            'Too much supervision',
            'Lack of flexibility',
            'Missing traditional employment benefits',
            'Limited job opportunities'
          ],
          correctAnswer: 2,
          explanation: 'The passage states workers "often lack traditional employment benefits."'
        }
      ]
    }
  ]
};

export const allTests = { sat: satTest, toefl: toeflTest, ielts: ieltsTest };
