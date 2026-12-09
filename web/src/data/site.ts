/* ==========================================================================
   OFFICIAL XANDY — site content
   --------------------------------------------------------------------------
   Everything editable lives here. Pages are generated from these objects, so a
   new project / archive piece / press mention is a new entry in an array — no
   layout work required. Only facts supplied by Xandy or verifiable in public
   sources are recorded below.
   ========================================================================== */

export const SITE = {
  name: 'OFFICIAL XANDY',
  legalName: 'Francis Chinonso Ikedinobi',
  handle: 'Official_xandy',
  location: 'Nigeria',
  city: 'Calabar',
  state: 'Cross River State',
  origin: 'Ora-Eri, Aguata LGA, Anambra State',
  school: 'University of Calabar',
  discipline: 'Pure Chemistry',
  level: '300-level student',
  email: 'francischinonso2009@gmail.com',
  url: 'https://officialxandy.github.io',
  tagline: 'Creating, building and exploring beyond the ordinary.',
  intro:
    'Welcome to my digital world. A collection of ideas, experiments, technology, creativity and projects.',
  description:
    'OFFICIAL XANDY — Francis Chinonso Ikedinobi. An independent digital creator in Nigeria building websites, AI experiments and 3D stories, including UNICAL Life 3D and XandyCore.',
  keywords: [
    'OFFICIAL XANDY',
    'Francis Chinonso Ikedinobi',
    'Official Xandy',
    'Nigerian digital creator',
    'UNICAL Life 3D',
    'XandyCore',
    'African folklore AI',
    'AI content creation Nigeria',
    'web developer Calabar',
  ],
} as const

/* -------------------------------------------------------------------------- */

export type ProjectStatus = 'Live' | 'In development' | 'Ongoing' | 'Concept'

export type ProjectLink = {
  label: string
  href: string
  kind: 'live' | 'social' | 'source'
}

export type ProjectMedia =
  | { kind: 'artwork' }
  | { kind: 'asset'; src: string; alt: string; caption?: string; tall?: boolean }

export type Project = {
  slug: string
  index: string
  title: string
  /** the quieter, editorial form of the title used inside the detail page */
  displayTitle: string
  category: string
  yearLabel: string
  status: ProjectStatus
  statusNote: string
  summary: string
  artwork: string
  thumb: string
  alt: string
  /** short line that hangs under the frame in the gallery */
  plaque: string
  role: string
  stack: string[]
  story: string[]
  links: ProjectLink[]
  media: ProjectMedia[]
  /** show inside the curved gallery */
  featured: boolean
}

export const PROJECTS: Project[] = [
  {
    slug: 'unicallife3d',
    index: '01',
    title: 'UNICAL Life 3D',
    displayTitle: 'UNICAL Life 3D',
    category: '3D · Campus experience',
    yearLabel: 'Live',
    status: 'Live',
    statusNote: 'Free in the browser — no install.',
    summary:
      'A 3D interactive campus experience built around the University of Calabar — eight semesters of money, study and daily student life, played straight from the browser.',
    artwork: 'unical',
    thumb: 'unical',
    alt: 'UNICAL Life 3D cover artwork — stacked campus buildings beneath a ochre moon, titled in ivory and gold.',
    plaque: 'Eight semesters, one campus.',
    role: 'Concept, design, build',
    stack: ['Web', '3D / WebGL', 'JavaScript', 'Firebase', 'GitHub Pages'],
    story: [
      'UNICAL Life 3D began with a simple question: what does campus life actually feel like? Not the brochure version — the real one, with hostel queues, lecture timetables, money that finishes before the month does, and friends who make all of it survivable.',
      'So I rebuilt the University of Calabar as a world you can walk through in a browser. You live the student experience across eight semesters, deciding how to spend your money, how to spend your study time, and how to spend the days between lectures. The campus is the interface.',
      'It is my most public build so far, and the project that taught me the most about performance on ordinary phones, loading states, and designing for people who are not sitting at a desk. It runs free at unical-life.web.app, and the press has used it as the example of what young Nigerian builders can ship.',
    ],
    links: [{ label: 'Open UNICAL Life 3D', href: 'https://unical-life.web.app/', kind: 'live' }],
    media: [
      { kind: 'artwork' },
      { kind: 'asset', src: 'storyArtwork', alt: 'Original XandyCore concept artwork — a riverside village at dusk.', caption: 'Concept direction from the XandyCore series, the storytelling wing of the same practice.' },
    ],
    featured: true,
  },
  {
    slug: 'xandycore',
    index: '02',
    title: 'XandyCore',
    displayTitle: 'XandyCore',
    category: 'Studio · African folklore',
    yearLabel: 'Ongoing series',
    status: 'Ongoing',
    statusNote: 'Publishing on YouTube Shorts and Facebook.',
    summary:
      'My creative studio for African folklore storytelling — AI-animated retellings of rare legends, directed, reviewed and published from a phone.',
    artwork: 'xandycore',
    thumb: 'xandycore',
    alt: 'XandyCore cover artwork — a firelit gathering beneath a great tree in a deep green landscape.',
    plaque: 'Rare African legends, retold for a phone screen.',
    role: 'Director, writer, publisher',
    stack: ['AI video generation', 'Prompt direction', 'YouTube Shorts', 'Facebook', 'Hark AI'],
    story: [
      'XandyCore is where the folklore lives. It is a channel and a creative practice built on one belief: the stories our elders told at dusk deserve a screen the next generation actually looks at.',
      'Each episode is a short, illustrated retelling — the Ozidi Saga from the Ijaw, Sikan and the Leopard Voice from the Efik, Emere the child of two worlds from Yoruba tradition, Kintu and Nambi from Buganda. The generation is fast; an episode takes less than two minutes to produce. The direction is not. I choose the setting, set the visual language, review the result and publish it myself.',
      'Working with AI on folklore raises hard questions, and I try not to dodge them. I have said publicly that I am still learning how much of each story comes from living tradition, and I would rather say that honestly than pretend the work is something it is not. The series is also why Neusroom profiled me in November 2026 — “I generate it in less than two minutes”: how a UNICAL student is retelling African legends from his phone.',
    ],
    links: [
      { label: 'Watch on YouTube', href: 'https://www.youtube.com/@xandy_core', kind: 'social' },
      { label: 'Follow on Facebook', href: 'https://www.facebook.com/profile.php?id=61595389551481', kind: 'social' },
    ],
    media: [
      { kind: 'artwork' },
      { kind: 'asset', src: 'storyArtwork', alt: 'A riverside village at dusk, original XandyCore concept artwork.', caption: 'Original concept artwork made for XandyCore — the visual direction behind the series.' },
    ],
    featured: true,
  },
  {
    slug: 'zan-d-ai',
    index: '03',
    title: 'Zan D AI',
    displayTitle: 'Zan D AI',
    category: 'AI · Assistant',
    yearLabel: 'In development',
    status: 'In development',
    statusNote: 'Private build — no public demo yet.',
    summary:
      'An AI assistant project exploring conversational intelligence and digital assistance — built to answer real questions and help finish real tasks.',
    artwork: 'zand',
    thumb: 'zand',
    alt: 'Zan D AI cover artwork — a quiet diagram of rings around a green centre, titled ZAN D.',
    plaque: 'A conversation with your own curiosity.',
    role: 'Product, prompt systems, interface',
    stack: ['LLM APIs', 'Conversational UI', 'Web', 'TypeScript'],
    story: [
      'Zan D is an experiment in what an assistant should feel like when it is designed by someone who grew up without one. Not a search box, not a gimmick — a calm, useful presence that understands a request and moves it forward.',
      'The work is in the boring, important parts: how a conversation is framed, how the assistant asks before it guesses, how its voice can stay human when the machine underneath is not. I am building it in the open on my own time, and it is not public yet.',
      'Everything I ship is honest about its stage. Zan D is in development, with no live demo — when there is one, it will appear here with a link you can actually open.',
    ],
    links: [],
    media: [{ kind: 'artwork' }],
    featured: true,
  },
  {
    slug: 'xandy-404-bot',
    index: '04',
    title: 'Xandy 404 Bot',
    displayTitle: 'Xandy 404 Bot',
    category: 'Automation · WhatsApp',
    yearLabel: 'In development',
    status: 'In development',
    statusNote: 'Private build — no public demo yet.',
    summary:
      'A WhatsApp automation and personal assistant project — bringing commands, answers and reminders into the chat people already use every day.',
    artwork: 'xandy404',
    thumb: 'xandy404',
    alt: 'Xandy 404 Bot cover artwork — a halftone field behind a large charcoal 404.',
    plaque: 'Commands, answers, reminders.',
    role: 'Automation design, bot logic',
    stack: ['WhatsApp automation', 'Node.js', 'APIs', 'Scheduling'],
    story: [
      'In Nigeria, WhatsApp is not an app — it is the operating system of daily life. So the most useful assistant I could build is not one that asks people to install something new. It is one that shows up where they already are.',
      'Xandy 404 Bot is a WhatsApp automation project: commands, quick answers, reminders and small workflows delivered inside a normal conversation. The name is a wink at the error page that started this whole practice.',
      'It is early and private. I am not going to show screenshots of a bot that is still learning to behave — but the intent is clear, and it will be documented here when it is ready.',
    ],
    links: [],
    media: [{ kind: 'artwork' }],
    featured: true,
  },
  {
    slug: 'experiments',
    index: '05',
    title: 'Other Experiments',
    displayTitle: 'Other Experiments',
    category: 'Lab · Work in progress',
    yearLabel: 'Ongoing',
    status: 'Ongoing',
    statusNote: 'A growing shelf of unfinished ideas.',
    summary:
      'A space reserved for the next website, the next application, the next strange idea that turns out to be useful. The shelf where everything else lives.',
    artwork: 'experiments',
    thumb: 'experiments',
    alt: 'Other Experiments cover artwork — a grid of circles, squares and arcs in charcoal, green and clay.',
    plaque: 'A space that keeps growing.',
    role: 'Ongoing practice',
    stack: ['Web', 'AI tooling', 'Interfaces', 'Prototypes'],
    story: [
      'Not everything needs a launch date. Some of the most useful things I make start as a private page, a test, a question about whether a browser can do something it probably should not.',
      'This is the shelf for those. Interfaces, small tools, experiments with AI and layout and motion. Some will graduate into their own exhibition; most will stay here quietly, which is fine.',
      'If you are building something adjacent and see a fit, the inbox is open.',
    ],
    links: [],
    media: [{ kind: 'artwork' }],
    featured: true,
  },
  {
    slug: 'xandy-drive',
    index: '06',
    title: 'Xandy Drive',
    displayTitle: 'Xandy Drive',
    category: 'Experiment · Real-time web',
    yearLabel: 'Built',
    status: 'Live',
    statusNote: 'A working experiment — two screens, no install.',
    summary:
      'A 3D driving experiment where a second phone becomes the remote controller. The game runs on one screen; the phone in your hand steers it.',
    artwork: 'drive',
    thumb: 'drive',
    alt: 'Xandy Drive cover artwork — a dashed amber racing line across an ink grid.',
    plaque: 'Your phone is the controller.',
    role: 'Experiment, design, build',
    stack: ['Three.js', 'WebRTC', 'PeerJS', 'Web Audio', 'JavaScript'],
    story: [
      'Xandy Drive started as a dare to the browser: can two phones in the same room talk to each other directly, with no app and no server in the middle?',
      'The answer was yes. One screen runs the 3D world; the other becomes a controller — steering, throttle, brake, boost, horn, camera. The handshake happens once; after that the connection is direct, peer to peer, fast enough to feel physical.',
      'It lives inside this site as an experiment, and it is the piece I point to when someone asks what the web can do on a mid-range Android phone in Calabar.',
    ],
    links: [],
    media: [{ kind: 'artwork' }],
    featured: true,
  },
]

/* -------------------------------------------------------------------------- */

export type ArchivePiece = {
  slug: string
  index: string
  title: string
  category: string
  yearLabel: string
  status: ProjectStatus
  summary: string
  artwork: string
  thumb: string
  alt: string
  plaque: string
  body: string[]
  links: ProjectLink[]
  /** describes where a real piece of media would live */
  watchNote?: string
}

export const ARCHIVE: ArchivePiece[] = [
  {
    slug: 'emere',
    index: 'A',
    title: 'Emere, the Child of Two Worlds',
    category: 'African folklore · Animated',
    yearLabel: 'Chapter 03',
    status: 'Ongoing',
    summary:
      'A mother who has buried three children follows a fourth into the forest. A Yoruba story about the children who belong to both worlds.',
    artwork: 'emere',
    thumb: 'emere',
    alt: 'Emere archive card — gold moon, dark forest and a lone figure in ivory.',
    plaque: 'A spirit queen, two calabashes, one choice.',
    body: [
      'Emere follows Abeni, a mother who has lost three children and is not prepared to lose a fourth. The story is set in a Yoruba village and borrows from the tradition of children who belong to the spirit world as much as to the one they were born into.',
      'It is the episode that opened the harder conversation around XandyCore: when AI paints a legend, what is being preserved and what is being imitated? I took that question to the press rather than around it.',
    ],
    links: [{ label: 'Watch on YouTube', href: 'https://www.youtube.com/@xandy_core', kind: 'social' }],
    watchNote: 'New episodes publish on the XandyCore channel — YouTube Shorts and Facebook.',
  },
  {
    slug: 'ozidi-saga',
    index: 'B',
    title: 'The Ozidi Saga',
    category: 'African folklore · Animated',
    yearLabel: '6 parts · Complete',
    status: 'Live',
    summary:
      'The Ijaw epic of Ozidi — a boy who grows with unnatural speed to avenge his father. Six parts, from the Niger Delta.',
    artwork: 'ozidi',
    thumb: 'ozidi',
    alt: 'The Ozidi Saga archive card — a gold sun over dark delta water with a small sail.',
    plaque: 'A boy who grows too fast, for one purpose.',
    body: [
      'The Ozidi Saga is one of the great oral epics of the Niger Delta, performed for days in its full form. The XandyCore retelling compresses it into six short illustrated parts, keeping the bones of the story: the murdered father, the remarkable child, the return.',
      'It was the first series I completed, and the one that taught me how much restraint short-form storytelling asks for.',
    ],
    links: [{ label: 'Watch the series', href: 'https://www.youtube.com/@xandy_core', kind: 'social' }],
    watchNote: 'Six parts, complete — on the XandyCore channel.',
  },
  {
    slug: 'sikan-and-the-leopard-voice',
    index: 'C',
    title: 'Sikan and the Leopard Voice',
    category: 'African folklore · Animated',
    yearLabel: '4 parts · Complete',
    status: 'Live',
    summary:
      'An Efik legend from Calabar — the city I was born and raised in — about a voice in the forest that does not belong to a person.',
    artwork: 'sikan',
    thumb: 'sikan',
    alt: 'Sikan archive card — a bone-coloured leopard mask over a field of gold spots at night.',
    plaque: 'The forest does not speak with a human voice.',
    body: [
      'Sikan is the closest story to home: an Efik legend from Calabar, the city that raised me. Four parts, closing with a finale that I still think is the most confident thing the series has done visually.',
      'I chose it deliberately as the third series. The Ozidi Saga and Emere travelled across cultures; Sikan came from the street outside.',
    ],
    links: [
      { label: 'Watch the finale', href: 'https://youtube.com/shorts/-LBmJUc5ITc', kind: 'social' },
      { label: 'Watch on Facebook', href: 'https://www.facebook.com/reel/1400102305537876', kind: 'social' },
    ],
    watchNote: 'Four parts, complete — finale linked above.',
  },
  {
    slug: 'kintu-and-nambi',
    index: 'D',
    title: 'Kintu and Nambi',
    category: 'African folklore · Animated',
    yearLabel: 'Coming next',
    status: 'Concept',
    summary:
      'The Buganda creation story of Kintu and Nambi — the first people, and the sky that sent a daughter down to earth.',
    artwork: 'kintu',
    thumb: 'kintu',
    alt: 'Kintu and Nambi archive card — a warm sun above green hills and a single figure.',
    plaque: 'The first people, and the sky that came down.',
    body: [
      'Kintu and Nambi is queued as the next XandyCore series — an East African story that stretches the range of the channel beyond Nigeria. The card here is a concept study, not a published episode.',
      'It is listed in the public channel slate and will move to the channel when the direction is right.',
    ],
    links: [{ label: 'Follow the channel', href: 'https://www.youtube.com/@xandy_core', kind: 'social' }],
    watchNote: 'In development — follow XandyCore to see it first.',
  },
  {
    slug: 'form-and-signal',
    index: 'E',
    title: 'Studies in Form and Signal',
    category: 'Creative experiment · Generative',
    yearLabel: 'Study',
    status: 'Ongoing',
    summary:
      'A generative study in pattern and restraint — what a shape does when you stop arranging it and start listening to it.',
    artwork: 'texture',
    thumb: 'texture',
    alt: 'Form and Signal study — concentric green and charcoal forms over a woven paper texture.',
    plaque: 'Less shape, more signal.',
    body: [
      'This is a visual experiment, not a product: a study in paper texture, concentric form and one green. I use these to keep my eye honest between builds.',
      'It opens the door for future visual work in the archive — posters, covers, identities — without changing a single line of layout.',
    ],
    links: [],
  },
  {
    slug: 'voice-carried',
    index: 'F',
    title: 'A Voice, Carried',
    category: 'Visual storytelling · Sound',
    yearLabel: 'Study',
    status: 'Ongoing',
    summary:
      'Narration studies for folklore episodes — how a story sounds before a single frame is drawn.',
    artwork: 'voice',
    thumb: 'voice',
    alt: 'A Voice, Carried — a tall bone-coloured waveform against charcoal.',
    plaque: 'The story starts as breath.',
    body: [
      'Before the animation, there is voice. These studies test pacing, pause and the way a narrator holds a room of one.',
      'The archive is built to grow: new work slots in as another card and another detail page.',
    ],
    links: [],
  },
]

/* -------------------------------------------------------------------------- */

export const FEATURED_PROJECTS = PROJECTS.filter((p) => p.featured)

export function projectBySlug(slug?: string) {
  return PROJECTS.find((p) => p.slug === slug)
}

export function archiveBySlug(slug?: string) {
  return ARCHIVE.find((p) => p.slug === slug)
}

/* -------------------------------------------------------------------------- */

export type PressItem = {
  slug: string
  publication: string
  headline: string
  dek: string
  date: string
  author?: string
  href: string
  topics: string[]
  pullQuote?: string
  artwork: string
  /** honest note about the artwork, since publication images are not reproduced here */
  artworkNote: string
}

export const PRESS: PressItem[] = [
  {
    slug: 'neusroom',
    publication: 'Neusroom',
    headline:
      '“I generate it in less than two minutes”: how a 300-level UNICAL student is retelling African legends from his phone',
    dek: 'A profile on XandyCore — how an episode is made in under two minutes, and the harder question underneath it: if an AI writes a legend and paints it, is anything being preserved, or only imitated?',
    date: 'November 4, 2026',
    author: 'Esther Emeka',
    href: 'https://neusroom.com/i-generate-it-in-less-than-two-minutes-how-a-300-level-unical-student-is-retelling-african-legends-from-his-phone/',
    topics: ['XandyCore', 'AI & storytelling', 'University of Calabar'],
    pullQuote:
      '“I give it instructions, review the result, and post. Hark AI handles most of the video creation, while I provide the direction and manage the posting.”',
    artwork: 'xandycore',
    artworkNote: 'Publication artwork not reproduced — original XandyCore cover shown.',
  },
  {
    slug: 'the-nations-news',
    publication: 'The Nations News',
    headline: 'AI content creation offers Nigeria new path to jobs, growth',
    dek: 'A national technology report on AI content creation as an economic opportunity, with a profile of Ikedinobi’s use of AI applications for digital storytelling and an interactive 3D campus project.',
    date: '2026',
    author: 'Usman David, Abuja',
    href: 'https://thenationsnewsnigeria.com/ai-content-creation-offers-nigeria-new-path-to-jobs-growth/',
    topics: ['AI & opportunity', 'Digital storytelling', 'UNICAL Life 3D'],
    pullQuote:
      'One of the young Nigerians exploring this emerging opportunity is Francis Chinonso Ikedinobi, a 300-level student of the University of Calabar, who uses AI-powered applications to produce digital stories inspired by African legends.',
    artwork: 'unical',
    artworkNote: 'Publication artwork not reproduced — original UNICAL Life 3D cover shown.',
  },
]

/* -------------------------------------------------------------------------- */

export type Social = {
  label: string
  handle: string
  href: string // empty string = placeholder awaiting the real profile URL
  note: string
}

export const SOCIALS: Social[] = [
  { label: 'GitHub', handle: 'Official_xandy', href: 'https://github.com/officialxandy', note: 'Source, experiments and this website.' },
  { label: 'YouTube', handle: 'Official_xandy', href: 'https://www.youtube.com/@xandy_core', note: 'XandyCore — the folklore series.' },
  { label: 'TikTok', handle: 'Official_xandy', href: '', note: 'Short-form storytelling clips.' },
  { label: 'Instagram', handle: 'Official_xandy', href: '', note: 'Visual studies and behind the scenes.' },
  { label: 'X (Twitter)', handle: 'Official_xandy', href: '', note: 'Notes while building.' },
  { label: 'Telegram', handle: 'Official_xandy', href: '', note: 'Direct messages and updates.' },
  { label: 'Facebook', handle: 'Official_xandy', href: 'https://www.facebook.com/profile.php?id=61595389551481', note: 'XandyCore episode premieres.' },
  { label: 'WhatsApp', handle: 'Official_xandy', href: '', note: 'Where Xandy 404 Bot is being built.' },
]

export const SOCIAL_NOTE =
  'Every social identity uses the same handle: Official_xandy. Where a profile link exists it is marked; the rest are held open until the exact profile URL is supplied — no guessed links.'

/* -------------------------------------------------------------------------- */

export type Capability = {
  title: string
  body: string
  index: string
}

export const CAPABILITIES: Capability[] = [
  {
    index: '01',
    title: 'Websites & digital products',
    body: 'Responsive, fast, accessible builds — from a single editorial page to a full product surface. HTML, CSS, JavaScript, React, TypeScript, Firebase and Git.',
  },
  {
    index: '02',
    title: '3D & interactive experiences',
    body: 'Browser-based 3D built for real devices: UNICAL Life 3D, Xandy Drive and the curved gallery you are standing in front of.',
  },
  {
    index: '03',
    title: 'AI experimentation',
    body: 'Prompt direction, generative video, assistant prototypes and the honest edges of what generative tools can and should do.',
  },
  {
    index: '04',
    title: 'Digital storytelling',
    body: 'African folklore adapted for short-form video — direction, review, narration pacing and publication, episode by episode.',
  },
]

/* -------------------------------------------------------------------------- */

export type TimelineEntry = {
  when: string
  title: string
  body: string
  note?: string
  href?: string
  linkLabel?: string
  tone?: 'solid' | 'quiet'
}

export const TIMELINE: TimelineEntry[] = [
  {
    when: 'Roots',
    title: 'Ora-Eri, Anambra — raised in Calabar',
    body: 'I am from Ora-Eri in Aguata LGA, Anambra State, and I was born and raised in Calabar, Cross River State. Two places, two languages, one sense that stories travel.',
    tone: 'quiet',
  },
  {
    when: 'Ongoing',
    title: 'Pure Chemistry at the University of Calabar',
    body: 'A 300-level Pure Chemistry student at UNICAL. The lab taught me method; the browser taught me reach. I do not think of them as separate lives.',
    tone: 'quiet',
  },
  {
    when: 'Building',
    title: 'Websites, then products',
    body: 'I started with pages, then kept going — interfaces, data, deployment. The more I built, the more I wanted to build things people could actually use, not just look at.',
    tone: 'quiet',
  },
  {
    when: 'Live',
    title: 'UNICAL Life 3D',
    body: 'A 3D interactive campus experience for the University of Calabar — eight semesters, played free in the browser.',
    href: 'https://unical-life.web.app/',
    linkLabel: 'Visit the project',
  },
  {
    when: 'October 2026',
    title: 'XandyCore goes live',
    body: 'AI-animated retellings of rare African legends on YouTube Shorts and Facebook. The Ozidi Saga (6 parts) and Sikan and the Leopard Voice (4 parts) are complete; Emere is in progress.',
    href: 'https://www.youtube.com/@xandy_core',
    linkLabel: 'Watch the series',
  },
  {
    when: 'November 4, 2026',
    title: 'Profiled by Neusroom',
    body: '“I generate it in less than two minutes”: how a 300-level UNICAL student is retelling African legends from his phone. Reported by Esther Emeka.',
    href: 'https://neusroom.com/i-generate-it-in-less-than-two-minutes-how-a-300-level-unical-student-is-retelling-african-legends-from-his-phone/',
    linkLabel: 'Read the feature',
  },
  {
    when: '2026',
    title: 'The Nations News',
    body: 'Included in a national report on AI content creation as a new path to jobs and growth in Nigeria.',
    href: 'https://thenationsnewsnigeria.com/ai-content-creation-offers-nigeria-new-path-to-jobs-growth/',
    linkLabel: 'Read the report',
  },
  {
    when: 'Now',
    title: 'Assistants and the next story',
    body: 'Zan D AI and Xandy 404 Bot are in development. Kintu and Nambi is queued for XandyCore, and this site is being rebuilt in public as the gallery it always should have been.',
  },
]

/* -------------------------------------------------------------------------- */

export const STATS = [
  { value: '2', label: 'publications' },
  { value: '03', label: 'live projects' },
  { value: '4', label: 'legends on screen' },
  { value: '∞', label: 'ideas on the shelf' },
]

export const CONTACT_OCCASIONS = [
  { title: 'Collaborations', body: 'Web builds, AI integrations, game projects and creative partnerships.' },
  { title: 'Press & interviews', body: 'AI in African storytelling, campus life as a builder, Nigerian indie software.' },
  { title: 'Speaking & mentorship', body: 'Talks with student communities and young builders finding their first tools.' },
]
