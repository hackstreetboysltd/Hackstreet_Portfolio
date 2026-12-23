export const suites = [
  {
    slug: 'sacco-management',
    name: 'SACCO management system',
    job: 'Run members, savings, and loans from one desk.',
    description:
      'A working system for savings and credit cooperatives. Staff can follow members, contributions, and day-to-day operations without juggling separate books.',
    audience: 'SACCOs and member-owned finance groups',
    does: [
      'Keep member records and savings activity in one place',
      'Give staff a clear view of daily operations',
      'Replace scattered spreadsheets with a single system',
    ],
    featured: true,
    image: '/images/suite-sacco.jpg',
    alt: 'A staff member working through records at a computer',
  },
  {
    slug: 'digital-apps-marketplace',
    name: 'Digital apps marketplace',
    job: 'Let buyers browse and get apps from one community.',
    description:
      'An online community for digital apps and products. Buyers can look through available software, compare what it does, and get what they need without hunting across scattered listings.',
    audience: 'People looking for ready software, and makers listing it',
    does: [
      'Browse apps and products in one place',
      'See what each listing is for before you commit',
      'Connect buyers with software that already exists',
    ],
    featured: true,
    image: '/images/suite-marketplace.jpg',
    alt: 'Traders and shoppers outside Nairobi City Market',
  },
  {
    slug: 'nse-investor-tracker',
    name: 'NSE investor tracker',
    job: 'Follow the Nairobi Securities Exchange from phone or web.',
    description:
      'A mobile and web tracker for people watching the Nairobi Securities Exchange. It helps investors keep a pulse on the market without living inside a terminal.',
    audience: 'Retail investors following the NSE',
    does: [
      'Follow NSE activity from a phone or browser',
      'Keep a simple pulse on the market',
      'Make market watching practical for everyday investors',
    ],
    featured: true,
    image: '/images/suite-nse.jpg',
    alt: 'An investor checking a market screen on a phone',
  },
  {
    slug: 'team-operations-portal',
    name: 'Team operations portal',
    job: 'Give a team one private place to work.',
    description:
      'A private work hub for a company team. Staff sign in and use one place for the work that usually lives across chat, files, and side tools.',
    audience: 'Internal teams that need a shared operating space',
    does: [
      'Keep team work behind a private sign-in',
      'Put day-to-day operations in one portal',
      'Cut the scramble across separate tools',
    ],
    featured: false,
    image: '/images/suite-team.jpg',
    alt: 'A developer working through a private laptop session',
  },
  {
    slug: 'trading-learning-platform',
    name: 'Trading learning platform',
    job: 'Take beginners through trading, step by step.',
    description:
      'A learning platform whose main subject is trading. It takes beginners through structured lessons so they can build skill instead of guessing from scattered tips.',
    audience: 'People learning to trade',
    does: [
      'Teach trading in a structured path',
      'Support beginners with lessons they can finish',
      'Keep learning in one platform',
    ],
    featured: false,
    image: '/images/suite-trading.jpg',
    alt: 'A learner at a desk with a laptop open',
  },
  {
    slug: 'shared-investment-pot',
    name: 'Shared investment pot',
    job: 'Run a phone-first pot for one investment crew.',
    description:
      'A phone-first shared investment pot for one crew. Each member can see what they can move, their slice of the whole pot, and the record of deposits and withdrawals.',
    audience: 'Small investment groups',
    does: [
      'Show each member their share of the pot',
      'Record deposits, withdrawals, and transfers',
      'Keep the group books checkable',
    ],
    featured: true,
    image: '/images/suite-pot.jpg',
    alt: 'A small crew standing together outdoors',
  },
  {
    slug: 'event-ticketing',
    name: 'Event ticketing',
    job: 'Sell and hold tickets for a live night.',
    description:
      'A web app for buying tickets to a live event. Guests can get in without paper lists, and organisers can see who is coming.',
    audience: 'Event organisers and guests',
    does: [
      'Sell tickets from the web',
      'Give guests a clear way to buy in',
      'Keep attendance tied to real tickets',
    ],
    featured: false,
    image: '/images/suite-tickets.jpg',
    alt: 'A crowd gathered for a live night concert',
  },
  {
    slug: 'home-healthcare-booking',
    name: 'Home healthcare booking',
    job: 'Help people in Nairobi find home healthcare.',
    description:
      'A mobile app that helps people in Nairobi find home healthcare. Patients can request care, and providers can be matched to visits at home.',
    audience: 'Patients and home-care providers in Nairobi',
    does: [
      'Help patients request care at home',
      'Connect them with available providers',
      'Make home healthcare easier to arrange',
    ],
    featured: true,
    image: '/images/suite-health.jpg',
    alt: 'A hospital building with rows of windows in Nairobi',
  },
  {
    slug: 'software-testing-portal',
    name: 'Software testing portal',
    job: 'Invite testers, collect reports, and close the loop.',
    description:
      'An invite-only portal for testing software. Teams put an app up for a set time, selected testers work through it, and reports come back in a structured way.',
    audience: 'Product teams that need real testers',
    does: [
      'Invite selected testers for a set window',
      'Let testers launch the app and report issues',
      'Collect findings the team can act on',
    ],
    featured: false,
    image: '/images/suite-testing.jpg',
    alt: 'A tester reviewing software on a laptop',
  },
  {
    slug: 'pupillage-management',
    name: 'Pupillage management platform',
    job: 'Follow Kenya School of Law pupillage from one programme desk.',
    description:
      'A management platform for the Kenya School of Law pupillage programme. It follows the programme so pupils, supervisors, and staff are not running it from scattered files.',
    audience: 'Kenya School of Law pupillage staff and pupils',
    does: [
      'Track the pupillage programme in one place',
      'Give staff a clear view of progress',
      'Replace scattered programme paperwork',
    ],
    featured: false,
    image: '/images/suite-pupillage.jpg',
    alt: 'An empty classroom with desks facing a chalkboard',
  },
  {
    slug: 'neighbourhood-delivery',
    name: 'Neighbourhood delivery marketplace',
    job: 'Let customers order from local vendors and get it delivered.',
    description:
      'An on-demand delivery platform for neighbourhood commerce. Customers order from local vendors, and riders move those orders through the neighbourhood.',
    audience: 'Local customers, vendors, and riders',
    does: [
      'Take orders from nearby vendors',
      'Give riders a clear delivery path',
      'Keep neighbourhood commerce moving',
    ],
    featured: false,
    image: '/images/suite-delivery.jpg',
    alt: 'A rider moving through a Nairobi street market',
  },
]

export function getSuite(slug) {
  return suites.find((suite) => suite.slug === slug) ?? null
}

export const featuredSuites = suites.filter((suite) => suite.featured)
