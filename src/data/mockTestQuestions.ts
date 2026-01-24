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
  description: 'A comprehensive SAT practice covering Reading & Writing and Math sections',
  totalTime: 45,
  sections: [
    {
      name: 'Reading & Writing',
      timeLimit: 1200, // 20 minutes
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
        },
        {
          id: 'sat-rw-6',
          passage: `The discovery of penicillin by Alexander Fleming in 1928 revolutionized medicine. Before antibiotics, even minor infections could prove fatal. Fleming's observation that mold could kill bacteria led to the development of the first widely used antibiotic, saving countless lives during World War II and beyond.`,
          question: 'What can be inferred about medical treatment before penicillin?',
          options: [
            'Doctors had no treatment options for any illness',
            'Infections were much more dangerous than they are today',
            'World War II had not yet begun',
            'Alexander Fleming was unknown in the medical community'
          ],
          correctAnswer: 1,
          explanation: 'The passage states that "even minor infections could prove fatal" before antibiotics.'
        },
        {
          id: 'sat-rw-7',
          passage: `While some argue that social media has made us more connected, others contend that it has actually increased feelings of isolation. Studies show that heavy social media users often report higher levels of loneliness and depression. However, _____ social media entirely may not be the answer, as it also provides valuable connections for many people.`,
          question: 'Which word best completes the sentence?',
          options: ['embracing', 'abandoning', 'promoting', 'celebrating'],
          correctAnswer: 1,
          explanation: '"Abandoning" fits the context of giving up social media as a potential but incomplete solution.'
        },
        {
          id: 'sat-rw-8',
          question: 'Which sentence uses punctuation correctly?',
          options: [
            'The students who forgot their homework, will receive a zero.',
            'The students, who forgot their homework will receive a zero.',
            'The students who forgot their homework will receive a zero.',
            'The students who, forgot their homework, will receive a zero.'
          ],
          correctAnswer: 2,
          explanation: 'This is a restrictive clause that should not be set off by commas.'
        },
        {
          id: 'sat-rw-9',
          passage: `The Amazon rainforest produces approximately 20% of the world's oxygen and houses an estimated 10% of all species on Earth. Deforestation threatens not only local ecosystems but also global climate patterns. Scientists warn that losing too much of the Amazon could trigger irreversible changes to weather systems worldwide.`,
          question: 'The primary purpose of this passage is to:',
          options: [
            'Describe the beauty of the Amazon rainforest',
            'Argue that deforestation should be banned',
            'Explain the Amazon\'s importance and the dangers of deforestation',
            'Compare the Amazon to other rainforests'
          ],
          correctAnswer: 2,
          explanation: 'The passage explains both the importance of the Amazon and the consequences of its loss.'
        },
        {
          id: 'sat-rw-10',
          question: 'Choose the sentence with correct subject-verb agreement.',
          options: [
            'Neither the teacher nor the students was prepared for the test.',
            'Neither the teacher nor the students were prepared for the test.',
            'Neither the students nor the teacher were prepared for the test.',
            'Neither the students nor teacher was prepared for the test.'
          ],
          correctAnswer: 1,
          explanation: 'When "neither...nor" connects subjects, the verb agrees with the closer subject (students = were).'
        }
      ]
    },
    {
      name: 'Math - No Calculator',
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
        },
        {
          id: 'sat-math-6',
          question: 'What is the slope of the line passing through points (2, 5) and (6, 13)?',
          options: ['1', '2', '3', '4'],
          correctAnswer: 1,
          explanation: 'Slope = (y₂ - y₁)/(x₂ - x₁) = (13 - 5)/(6 - 2) = 8/4 = 2'
        },
        {
          id: 'sat-math-7',
          question: 'Simplify: (x³)(x⁴)',
          options: ['x⁷', 'x¹²', '2x⁷', 'x¹'],
          correctAnswer: 0,
          explanation: 'When multiplying powers with the same base, add the exponents: x³⁺⁴ = x⁷'
        },
        {
          id: 'sat-math-8',
          question: 'If f(x) = 2x² - 3x + 1, what is f(2)?',
          options: ['1', '3', '5', '7'],
          correctAnswer: 1,
          explanation: 'f(2) = 2(2)² - 3(2) + 1 = 2(4) - 6 + 1 = 8 - 6 + 1 = 3'
        }
      ]
    },
    {
      name: 'Math - Calculator',
      timeLimit: 900, // 15 minutes
      questions: [
        {
          id: 'sat-math-c1',
          question: 'A store offers a 20% discount on a $85 item. What is the sale price?',
          options: ['$17', '$65', '$68', '$80'],
          correctAnswer: 2,
          explanation: 'Discount = 85 × 0.20 = $17. Sale price = 85 - 17 = $68'
        },
        {
          id: 'sat-math-c2',
          question: 'The mean of five numbers is 12. If four of the numbers are 8, 10, 14, and 16, what is the fifth number?',
          options: ['10', '12', '14', '16'],
          correctAnswer: 1,
          explanation: 'Sum = 5 × 12 = 60. Fifth number = 60 - (8 + 10 + 14 + 16) = 60 - 48 = 12'
        },
        {
          id: 'sat-math-c3',
          question: 'A triangle has angles measuring 45°, 75°, and x°. What is the value of x?',
          options: ['45', '55', '60', '65'],
          correctAnswer: 2,
          explanation: 'Sum of angles in a triangle = 180°. x = 180 - 45 - 75 = 60°'
        },
        {
          id: 'sat-math-c4',
          question: 'If a car depreciates by 15% per year and costs $20,000 new, what is its value after one year?',
          options: ['$3,000', '$15,000', '$17,000', '$18,500'],
          correctAnswer: 2,
          explanation: 'Depreciation = 20,000 × 0.15 = $3,000. Value = 20,000 - 3,000 = $17,000'
        },
        {
          id: 'sat-math-c5',
          question: 'The probability of rain on Monday is 0.3 and on Tuesday is 0.4. What is the probability of rain on both days (assuming independence)?',
          options: ['0.12', '0.35', '0.58', '0.70'],
          correctAnswer: 0,
          explanation: 'P(both) = P(Monday) × P(Tuesday) = 0.3 × 0.4 = 0.12'
        },
        {
          id: 'sat-math-c6',
          question: 'A rectangular garden has a perimeter of 56 feet. If the length is 4 feet more than the width, what is the width?',
          options: ['10 feet', '12 feet', '14 feet', '16 feet'],
          correctAnswer: 1,
          explanation: 'Let w = width, l = w + 4. Perimeter = 2l + 2w = 56. 2(w+4) + 2w = 56. 4w + 8 = 56. w = 12'
        },
        {
          id: 'sat-math-c7',
          question: 'What is 15% of 240?',
          options: ['24', '32', '36', '48'],
          correctAnswer: 2,
          explanation: '15% of 240 = 0.15 × 240 = 36'
        }
      ]
    }
  ]
};

// TOEFL Reading & Listening Mini Test
export const toeflTest: MockTest = {
  type: 'toefl',
  name: 'TOEFL iBT Practice Test',
  description: 'Comprehensive TOEFL practice covering reading comprehension and vocabulary',
  totalTime: 40,
  sections: [
    {
      name: 'Reading Comprehension',
      timeLimit: 1200, // 20 minutes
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
          question: 'The word "unprecedented" is closest in meaning to:',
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
        },
        {
          id: 'toefl-r-6',
          passage: `The construction of the Panama Canal, completed in 1914, represented one of the greatest engineering achievements of the early 20th century. The 50-mile waterway connects the Atlantic and Pacific Oceans, eliminating the need for ships to travel around South America. The project faced numerous challenges, including tropical diseases, difficult terrain, and the need to create the largest man-made lake at that time.`,
          question: 'What was one of the major challenges in building the Panama Canal?',
          options: [
            'Lack of workers',
            'Tropical diseases',
            'Insufficient funding',
            'Opposition from local governments'
          ],
          correctAnswer: 1,
          explanation: 'The passage mentions "tropical diseases" as one of the challenges faced during construction.'
        },
        {
          id: 'toefl-r-7',
          passage: `The theory of plate tectonics explains how Earth's outer layer is divided into several large plates that slowly move over time. This movement is responsible for earthquakes, volcanic activity, and the formation of mountain ranges. The theory was developed in the 1960s and has since become fundamental to our understanding of geology.`,
          question: 'According to the passage, plate tectonics is responsible for:',
          options: [
            'Only earthquakes',
            'Only volcanic activity',
            'Earthquakes, volcanoes, and mountain formation',
            'The rotation of the Earth'
          ],
          correctAnswer: 2,
          explanation: 'The passage states that plate movement "is responsible for earthquakes, volcanic activity, and the formation of mountain ranges."'
        },
        {
          id: 'toefl-r-8',
          passage: `The printing press, invented by Johannes Gutenberg around 1440, revolutionized the spread of knowledge in Europe. Before this invention, books were copied by hand, making them expensive and rare. The printing press allowed for mass production of books, leading to increased literacy rates and the wider dissemination of ideas.`,
          question: 'What was a direct result of the invention of the printing press?',
          options: [
            'Books became more expensive',
            'Fewer people learned to read',
            'Knowledge spread more widely',
            'Hand-copied books became more popular'
          ],
          correctAnswer: 2,
          explanation: 'The passage states that the printing press led to "increased literacy rates and the wider dissemination of ideas."'
        }
      ]
    },
    {
      name: 'Vocabulary in Context',
      timeLimit: 900, // 15 minutes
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
        },
        {
          id: 'toefl-v-6',
          question: 'The _____ of the new policy was hotly debated among lawmakers.',
          options: ['implementation', 'destruction', 'negligence', 'avoidance'],
          correctAnswer: 0,
          explanation: '"Implementation" refers to putting a policy into effect, which is what lawmakers would debate.'
        },
        {
          id: 'toefl-v-7',
          question: 'The ancient ruins were remarkably _____, considering they were over 2,000 years old.',
          options: ['deteriorated', 'preserved', 'demolished', 'neglected'],
          correctAnswer: 1,
          explanation: '"Preserved" means kept in good condition, which is remarkable for ancient ruins.'
        },
        {
          id: 'toefl-v-8',
          question: 'The artist\'s work was considered _____ because it challenged traditional conventions.',
          options: ['conventional', 'traditional', 'avant-garde', 'ordinary'],
          correctAnswer: 2,
          explanation: '"Avant-garde" describes innovative or experimental work that challenges conventions.'
        },
        {
          id: 'toefl-v-9',
          question: 'The new regulations were designed to _____ harmful emissions from factories.',
          options: ['increase', 'mitigate', 'encourage', 'amplify'],
          correctAnswer: 1,
          explanation: '"Mitigate" means to reduce or lessen the severity of something harmful.'
        },
        {
          id: 'toefl-v-10',
          question: 'The _____ between the two countries led to decades of tension.',
          options: ['alliance', 'cooperation', 'discord', 'harmony'],
          correctAnswer: 2,
          explanation: '"Discord" means disagreement or conflict, which would cause tension.'
        }
      ]
    }
  ]
};

// IELTS Reading Mini Test
export const ieltsTest: MockTest = {
  type: 'ielts',
  name: 'IELTS Academic Practice Test',
  description: 'Comprehensive IELTS reading comprehension practice',
  totalTime: 45,
  sections: [
    {
      name: 'Reading Passage 1 - Environment',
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
        },
        {
          id: 'ielts-r1-6',
          passage: `Ocean plastic pollution has become one of the most pressing environmental issues of our time. An estimated 8 million metric tons of plastic enter the oceans each year, harming marine life and ecosystems. Microplastics, tiny fragments of degraded plastic, have been found in marine organisms at every level of the food chain.`,
          question: 'How much plastic enters the oceans annually?',
          options: ['1 million metric tons', '5 million metric tons', '8 million metric tons', '15 million metric tons'],
          correctAnswer: 2,
          explanation: 'The passage states "8 million metric tons of plastic enter the oceans each year."'
        },
        {
          id: 'ielts-r1-7',
          question: 'What are microplastics?',
          options: [
            'Large pieces of ocean debris',
            'Tiny fragments of degraded plastic',
            'A type of marine organism',
            'A new recycling material'
          ],
          correctAnswer: 1,
          explanation: 'The passage defines microplastics as "tiny fragments of degraded plastic."'
        }
      ]
    },
    {
      name: 'Reading Passage 2 - Technology',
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
        },
        {
          id: 'ielts-r2-6',
          passage: `5G technology represents the fifth generation of mobile network technology, offering significantly faster speeds and lower latency than its predecessors. This advancement enables new applications such as autonomous vehicles, remote surgery, and smart cities. However, the rollout of 5G infrastructure requires substantial investment and has faced opposition in some areas due to health concerns.`,
          question: 'What is one benefit of 5G technology mentioned in the passage?',
          options: [
            'Lower costs for consumers',
            'Enabling autonomous vehicles',
            'Reduced infrastructure needs',
            'Fewer health concerns'
          ],
          correctAnswer: 1,
          explanation: 'The passage mentions "autonomous vehicles" as one application enabled by 5G.'
        },
        {
          id: 'ielts-r2-7',
          question: 'What challenge has the rollout of 5G faced?',
          options: [
            'Lack of technological capability',
            'Opposition due to health concerns',
            'No demand from consumers',
            'Government prohibition'
          ],
          correctAnswer: 1,
          explanation: 'The passage states 5G "has faced opposition in some areas due to health concerns."'
        }
      ]
    },
    {
      name: 'Reading Passage 3 - Society',
      timeLimit: 900, // 15 minutes
      questions: [
        {
          id: 'ielts-r3-1',
          passage: `Universal Basic Income (UBI) is a concept where all citizens receive a regular, unconditional sum of money from the government, regardless of employment status. Proponents argue that UBI could reduce poverty, provide a safety net in an era of automation, and give people more freedom to pursue education or entrepreneurship. Critics contend that it would be too expensive, reduce the incentive to work, and potentially lead to inflation.`,
          question: 'According to supporters, what is one benefit of UBI?',
          options: [
            'It would increase working hours',
            'It could reduce poverty',
            'It would lower government spending',
            'It would eliminate all other social programs'
          ],
          correctAnswer: 1,
          explanation: 'The passage states that proponents argue UBI "could reduce poverty."'
        },
        {
          id: 'ielts-r3-2',
          question: 'What concern do critics have about UBI?',
          options: [
            'It would only help the wealthy',
            'It might reduce work incentive',
            'It would increase poverty',
            'It is too difficult to implement'
          ],
          correctAnswer: 1,
          explanation: 'Critics argue UBI would "reduce the incentive to work."'
        },
        {
          id: 'ielts-r3-3',
          passage: `The aging population in developed countries presents both challenges and opportunities. As life expectancy increases and birth rates decline, the proportion of elderly people in society grows. This demographic shift strains pension systems and healthcare infrastructure, but also creates new markets for products and services tailored to older consumers.`,
          question: 'What causes the proportion of elderly people in society to grow?',
          options: [
            'Higher birth rates only',
            'Lower life expectancy',
            'Increased life expectancy and declining birth rates',
            'Immigration patterns only'
          ],
          correctAnswer: 2,
          explanation: 'The passage mentions both "life expectancy increases" and "birth rates decline" as causes.'
        },
        {
          id: 'ielts-r3-4',
          passage: `Remote work has become increasingly prevalent since the global pandemic of 2020. Many companies have discovered that employees can be productive working from home, leading to hybrid work arrangements. However, remote work also poses challenges, including maintaining company culture, ensuring work-life balance, and addressing feelings of isolation among workers.`,
          question: 'What challenge of remote work is mentioned in the passage?',
          options: [
            'Decreased productivity',
            'Higher costs for companies',
            'Maintaining company culture',
            'Lack of technology'
          ],
          correctAnswer: 2,
          explanation: 'The passage lists "maintaining company culture" as one of the challenges.'
        },
        {
          id: 'ielts-r3-5',
          passage: `The rise of social media has transformed how people communicate, consume news, and form opinions. While these platforms connect billions of people worldwide, they have also been criticized for spreading misinformation, creating echo chambers, and negatively impacting mental health, particularly among young users.`,
          question: 'What negative effect of social media is mentioned?',
          options: [
            'Connecting people worldwide',
            'Spreading misinformation',
            'Improving mental health',
            'Increasing news accuracy'
          ],
          correctAnswer: 1,
          explanation: 'The passage mentions "spreading misinformation" as a criticism of social media.'
        },
        {
          id: 'ielts-r3-6',
          question: 'Who is particularly affected by the mental health impacts of social media?',
          options: [
            'Business executives',
            'Politicians',
            'Young users',
            'Journalists'
          ],
          correctAnswer: 2,
          explanation: 'The passage states mental health impact is concerning "particularly among young users."'
        },
        {
          id: 'ielts-r3-7',
          passage: `Education systems worldwide are adapting to prepare students for a rapidly changing job market. Skills such as critical thinking, creativity, and digital literacy are increasingly emphasized alongside traditional subjects. Many educators argue that the ability to learn continuously throughout life is more important than memorizing facts.`,
          question: 'What skill is becoming more important in modern education?',
          options: [
            'Memorization of facts',
            'Critical thinking',
            'Handwriting',
            'Physical education'
          ],
          correctAnswer: 1,
          explanation: 'The passage mentions "critical thinking" as one of the increasingly emphasized skills.'
        },
        {
          id: 'ielts-r3-8',
          question: 'What do many educators believe is most important?',
          options: [
            'Memorizing as many facts as possible',
            'The ability to learn continuously throughout life',
            'Focusing only on traditional subjects',
            'Avoiding digital technology'
          ],
          correctAnswer: 1,
          explanation: 'The passage states "the ability to learn continuously throughout life is more important than memorizing facts."'
        }
      ]
    }
  ]
};

export const allTests = { sat: satTest, toefl: toeflTest, ielts: ieltsTest };
