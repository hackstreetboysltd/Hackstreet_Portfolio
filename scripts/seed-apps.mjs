import { suites } from '../src/data/suites.js'
import pg from 'pg'

const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL is required')
  process.exit(1)
}

const pool = new pg.Pool({
  connectionString: url,
  ssl: url.includes('localhost') ? false : { rejectUnauthorized: false },
})

try {
  for (const suite of suites) {
    await pool.query(
      `INSERT INTO apps (
        slug, name, aliases, logo, card_hue, job, description, audience, sector, does,
        featured, image, alt, card_image, card_alt, price_ksh, launch_url, published
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
      ON CONFLICT (slug) DO UPDATE SET
        name = EXCLUDED.name,
        aliases = EXCLUDED.aliases,
        logo = EXCLUDED.logo,
        card_hue = EXCLUDED.card_hue,
        job = EXCLUDED.job,
        description = EXCLUDED.description,
        audience = EXCLUDED.audience,
        sector = EXCLUDED.sector,
        does = EXCLUDED.does,
        featured = EXCLUDED.featured,
        image = EXCLUDED.image,
        alt = EXCLUDED.alt,
        card_image = EXCLUDED.card_image,
        card_alt = EXCLUDED.card_alt,
        updated_at = now()`,
      [
        suite.slug,
        suite.name,
        JSON.stringify(suite.aliases ?? []),
        suite.logo ?? '',
        JSON.stringify(suite.cardHue ?? []),
        suite.job ?? '',
        suite.description ?? '',
        suite.audience ?? '',
        suite.sector ?? '',
        JSON.stringify(suite.does ?? []),
        Boolean(suite.featured),
        suite.image ?? '',
        suite.alt ?? '',
        suite.cardImage ?? '',
        suite.cardAlt ?? '',
        null,
        null,
        true,
      ],
    )
  }
  console.log(`Seeded ${suites.length} apps.`)
} finally {
  await pool.end()
}