export const suites = [
  {
    slug: 'sacco-management',
    name: 'SACCO Software',
    brandName: 'Hackstreet Akiba',
    aliases: ['SACCO management system', 'Mo-Shakers', 'Akiba'],
    logo: '/images/logos/sacco-management.svg',
    cardHue: ['#16325c', '#c4a15a'],
    job: 'Run members, savings, and loans from one desk.',
    description:
      'A working system for savings and credit cooperatives. Staff can follow members, contributions, and day-to-day operations without juggling separate books.',
    audience: 'SACCOs and member-owned finance groups',
    sector: 'Finance',
    does: [
      'Keep member records and savings activity in one place',
      'Give staff a clear view of daily operations',
      'Replace scattered spreadsheets with a single system',
    ],
    featured: true,
    image: '/images/suite-sacco.jpg',
    alt: 'A calculator, coins, cash, and a handwritten savings notebook',
    cardImage: '/images/card-sacco-management.jpg',
    cardAlt: 'A laptop budget, receipts, and a calculator on a desk',
  },
  {
    slug: 'digital-apps-marketplace',
    name: 'Apps Marketplace',
    brandName: 'Hackstreet Shiriki',
    aliases: ['Digital apps marketplace', 'Shiriki'],
    logo: '/images/logos/digital-apps-marketplace.svg',
    cardHue: ['#2a245c', '#7a68c4'],
    job: 'Let buyers browse and get apps from one community.',
    description:
      'An online community for digital apps and products. Buyers can look through available software, compare what it does, and get what they need without hunting across scattered listings.',
    audience: 'People looking for ready software, and makers listing it',
    sector: 'Commerce',
    does: [
      'Browse apps and products in one place',
      'See what each listing is for before you commit',
      'Connect buyers with software that already exists',
    ],
    featured: true,
    image: '/images/suite-marketplace.jpg',
    alt: 'Hands browsing a product catalog on a laptop',
    cardImage: '/images/card-digital-apps-marketplace.jpg',
    cardAlt: 'Hands shopping on a laptop while holding a payment card',
  },
  {
    slug: 'nse-investor-tracker',
    name: 'NSE Investor Tracker',
    brandName: 'Hackstreet Dira',
    aliases: ['NSE investor tracker', 'Investor Pulse', 'Dira'],
    logo: '/images/logos/nse-investor-tracker.svg',
    cardHue: ['#0d3a46', '#2f9a8e'],
    job: 'Follow the Nairobi Securities Exchange from phone or web.',
    description:
      'A mobile and web tracker for people watching the Nairobi Securities Exchange. It helps investors keep a pulse on the market without living inside a terminal.',
    audience: 'Retail investors following the NSE',
    sector: 'Finance',
    does: [
      'Follow NSE activity from a phone or browser',
      'Keep a simple pulse on the market',
      'Make market watching practical for everyday investors',
    ],
    featured: true,
    image: '/images/suite-nse.jpg',
    alt: 'A hand holding a phone with a market chart',
    cardImage: '/images/card-nse-investor-tracker.jpg',
    cardAlt: 'A hand holding a phone with a market chart',
  },
  {
    slug: 'team-operations-portal',
    name: 'Team Operations Portal',
    brandName: 'Hackstreet Internal App',
    aliases: ['Team operations portal', 'Internal App'],
    logo: '/images/logos/team-operations-portal.svg',
    cardHue: ['#1c3348', '#5b7c96'],
    job: 'Give a team one private place to work.',
    description:
      'A private work hub for a company team. Staff sign in and use one place for the work that usually lives across chat, files, and side tools.',
    audience: 'Internal teams that need a shared operating space',
    sector: 'Operations',
    does: [
      'Keep team work behind a private sign-in',
      'Put day-to-day operations in one portal',
      'Cut the scramble across separate tools',
    ],
    featured: false,
    image: '/images/suite-team.jpg',
    alt: 'An empty office desk with laptops and monitors',
    cardImage: '/images/card-team-operations-portal.jpg',
    cardAlt: 'A laptop on a quiet desk by a window',
  },
  {
    slug: 'trading-learning-platform',
    name: 'Trading Academy',
    brandName: 'Hackstreet Soko',
    aliases: ['Trading learning platform', 'Tradey Markets', 'Soko'],
    logo: '/images/logos/trading-learning-platform.svg',
    cardHue: ['#5a2c12', '#d4893a'],
    job: 'Take beginners through trading, step by step.',
    description:
      'A learning platform whose main subject is trading. It takes beginners through structured lessons so they can build skill instead of guessing from scattered tips.',
    audience: 'People learning to trade',
    sector: 'Finance',
    does: [
      'Teach trading in a structured path',
      'Support beginners with lessons they can finish',
      'Keep learning in one platform',
    ],
    featured: false,
    image: '/images/suite-trading.jpg',
    alt: 'A trading desk with a laptop, phone charts, and printed graphs',
    cardImage: '/images/card-trading-learning-platform.jpg',
    cardAlt: 'Handwritten trading notes on a desk',
  },
  {
    slug: 'shared-investment-pot',
    name: 'Group Investment Pot',
    brandName: 'Hackstreet Mfuko',
    aliases: ['Shared investment pot', 'Chama Pot', 'PesaMatters', 'Mfuko'],
    logo: '/images/logos/shared-investment-pot.svg',
    cardHue: ['#163d32', '#4f8f68'],
    job: 'Run a phone-first pot for one investment crew.',
    description:
      'A phone-first shared investment pot for one crew. Each member can see what they can move, their slice of the whole pot, and the record of deposits and withdrawals.',
    audience: 'Small investment groups',
    sector: 'Finance',
    does: [
      'Show each member their share of the pot',
      'Record deposits, withdrawals, and transfers',
      'Keep the group books checkable',
    ],
    featured: true,
    image: '/images/suite-pot.jpg',
    alt: 'Hands, coffee cups, and a phone on a shared cafe table',
    cardImage: '/images/card-shared-investment-pot.jpg',
    cardAlt: 'Hands, phones, and coffee cups on a shared cafe table',
  },
  {
    slug: 'event-ticketing',
    name: 'Event Ticketing',
    brandName: 'Hackstreet Sherehe',
    aliases: ['Event ticketing', 'Sherehe'],
    logo: '/images/logos/event-ticketing.svg',
    cardHue: ['#3a1838', '#b04d72'],
    job: 'Sell and hold tickets for a live night.',
    description:
      'A web app for buying tickets to a live event. Guests can get in without paper lists, and organisers can see who is coming.',
    audience: 'Event organisers and guests',
    sector: 'Events',
    does: [
      'Sell tickets from the web',
      'Give guests a clear way to buy in',
      'Keep attendance tied to real tickets',
    ],
    featured: false,
    image: '/images/suite-tickets.jpg',
    alt: 'Stage lights on a dark concert rig',
    cardImage: '/images/card-event-ticketing.jpg',
    cardAlt: 'Hands holding cinema tickets',
  },
  {
    slug: 'home-healthcare-booking',
    name: 'Home Healthcare Booking',
    brandName: 'Hackstreet Afya',
    aliases: ['Home healthcare booking', 'JANELL HEALTH', 'Afya'],
    logo: '/images/logos/home-healthcare-booking.svg',
    cardHue: ['#1a4540', '#6aaa8c'],
    job: 'Help people in Nairobi find home healthcare.',
    description:
      'A mobile app that helps people in Nairobi find home healthcare. Patients can request care, and providers can be matched to visits at home.',
    audience: 'Patients and home-care providers in Nairobi',
    sector: 'Health',
    does: [
      'Help patients request care at home',
      'Connect them with available providers',
      'Make home healthcare easier to arrange',
    ],
    featured: true,
    image: '/images/suite-health.jpg',
    alt: 'A hospital building with rows of windows in Nairobi',
    cardImage: '/images/card-home-healthcare-booking.jpg',
    cardAlt: 'A blood pressure cuff, pill organiser, and medicines on a bed',
  },
  {
    slug: 'software-testing-portal',
    name: 'Software Testing Portal',
    brandName: 'Hackstreet Jaribu',
    aliases: ['Software testing portal', 'Testicon', 'Jaribu'],
    logo: '/images/logos/software-testing-portal.svg',
    cardHue: ['#27244e', '#5d6eae'],
    job: 'Invite testers, collect reports, and close the loop.',
    description:
      'An invite-only portal for testing software. Teams put an app up for a set time, selected testers work through it, and reports come back in a structured way.',
    audience: 'Product teams that need real testers',
    sector: 'Operations',
    does: [
      'Invite selected testers for a set window',
      'Let testers launch the app and report issues',
      'Collect findings the team can act on',
    ],
    featured: false,
    image: '/images/suite-testing.jpg',
    alt: 'A hand checking a test plan beside two laptop screens',
    cardImage: '/images/card-software-testing-portal.jpg',
    cardAlt: 'A tester’s desk with a laptop, monitor, phone, and tablet',
  },
  {
    slug: 'pupillage-management',
    name: 'Pupillage Manager',
    brandName: 'Hackstreet Sheria',
    aliases: ['Pupillage management platform', 'Sheria'],
    logo: '/images/logos/pupillage-management.svg',
    cardHue: ['#3a2030', '#8c5162'],
    job: 'Follow Kenya School of Law pupillage from one programme desk.',
    description:
      'A management platform for the Kenya School of Law pupillage programme. It follows the programme so pupils, supervisors, and staff are not running it from scattered files.',
    audience: 'Kenya School of Law pupillage staff and pupils',
    sector: 'Education',
    does: [
      'Track the pupillage programme in one place',
      'Give staff a clear view of progress',
      'Replace scattered programme paperwork',
    ],
    featured: false,
    image: '/images/suite-pupillage.jpg',
    alt: 'An empty classroom with desks facing a chalkboard',
    cardImage: '/images/card-pupillage-management.jpg',
    cardAlt: 'A law book and papers on a wooden desk',
  },
  {
    slug: 'neighbourhood-delivery',
    name: 'Neighbourhood Delivery',
    brandName: 'Hackstreet Mtaani',
    aliases: ['Neighbourhood delivery marketplace', 'Mtaani'],
    logo: '/images/logos/neighbourhood-delivery.svg',
    cardHue: ['#5c2a20', '#c56a3c'],
    job: 'Let customers order from local vendors and get it delivered.',
    description:
      'An on-demand delivery platform for neighbourhood commerce. Customers order from local vendors, and riders move those orders through the neighbourhood.',
    audience: 'Local customers, vendors, and riders',
    sector: 'Commerce',
    does: [
      'Take orders from nearby vendors',
      'Give riders a clear delivery path',
      'Keep neighbourhood commerce moving',
    ],
    featured: false,
    image: '/images/suite-delivery.jpg',
    alt: 'A packed paper delivery bag on a counter',
    cardImage: '/images/card-neighbourhood-delivery.jpg',
    cardAlt: 'Hands sealing a packed cardboard box',
  },
]

export function officialName(app) {
  return app?.brandName?.trim() || app?.name || ''
}

export function displayName(app) {
  return app?.name || ''
}

export function getSuite(slug) {
  return suites.find((suite) => suite.slug === slug) ?? null
}

export const featuredSuites = suites.filter((suite) => suite.featured)

export const sectors = ['Finance', 'Commerce', 'Health', 'Education', 'Operations', 'Events']

const sectorBlurbs = {
  Finance: 'SACCO books, market watching, trading lessons, and shared pots.',
  Commerce: 'App marketplaces and neighbourhood delivery.',
  Health: 'Care at home for patients and providers in Nairobi.',
  Education: 'Kenya School of Law pupillage, followed from one desk.',
  Operations: 'Private team portals and invite-only software testing.',
  Events: 'Ticket sales and guest lists for a live night.',
}

const sectorCoverSlugs = {
  Finance: ['sacco-management', 'nse-investor-tracker', 'shared-investment-pot'],
  Commerce: ['digital-apps-marketplace', 'neighbourhood-delivery'],
  Health: ['home-healthcare-booking'],
  Education: ['pupillage-management'],
  Operations: ['team-operations-portal', 'software-testing-portal'],
  Events: ['event-ticketing'],
}

export function sectorSlug(sector) {
  return sector.toLowerCase()
}

export function sectorPath(sector) {
  return `/products/sector/${sectorSlug(sector)}`
}

export function getSector(slug) {
  return sectors.find((sector) => sectorSlug(sector) === slug?.toLowerCase()) ?? null
}

export function suitesInSector(sector) {
  return suites.filter((suite) => suite.sector === sector)
}

export function sectorPhotos(sector) {
  return (sectorCoverSlugs[sector] ?? [])
    .map((slug) => getSuite(slug))
    .filter(Boolean)
    .map((suite) => ({ src: suite.image, alt: suite.alt }))
}

const sectorCardArt = {
  Finance: {
    src: '/images/card-sector-finance.jpg',
    alt: 'A calculator, coins, and a notebook on a finance desk',
  },
  Commerce: {
    src: '/images/card-sector-commerce.jpg',
    alt: 'A miniature shopping cart with packages on a laptop keyboard',
  },
  Health: {
    src: '/images/card-sector-health.jpg',
    alt: 'A first aid kit, stethoscope, and gloves',
  },
  Education: {
    src: '/images/card-sector-education.jpg',
    alt: 'Law books on wooden library shelves',
  },
  Operations: {
    src: '/images/card-sector-operations.jpg',
    alt: 'A laptop open on a table in an empty office lounge',
  },
  Events: {
    src: '/images/card-sector-events.jpg',
    alt: 'An empty concert hall with red seats facing the stage',
  },
}

export function sectorCover(sector) {
  return sectorCardArt[sector] ?? sectorPhotos(sector)[0] ?? null
}

export function sectorBlurb(sector) {
  return sectorBlurbs[sector] ?? ''
}

export function homeSectors() {
  return sectors.map((sector) => ({
    sector,
    path: sectorPath(sector),
    cover: sectorCover(sector),
    blurb: sectorBlurb(sector),
    count: suitesInSector(sector).length,
  }))
}
