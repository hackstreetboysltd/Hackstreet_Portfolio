export type AppRow = {
  id: string
  slug: string
  name: string
  brand_name: string
  aliases: string[]
  logo: string
  card_hue: string[]
  job: string
  description: string
  audience: string
  sector: string
  does: string[]
  featured: boolean
  image: string
  alt: string
  card_image: string
  card_alt: string
  price_ksh: number | null
  launch_url: string | null
  published: boolean
  created_at: Date
  updated_at: Date
}

export function rowToPublicApp(row: AppRow) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brandName: row.brand_name ?? '',
    aliases: row.aliases ?? [],
    logo: row.logo,
    cardHue: row.card_hue ?? [],
    job: row.job,
    description: row.description,
    audience: row.audience,
    sector: row.sector,
    does: row.does ?? [],
    featured: row.featured,
    image: row.image,
    alt: row.alt,
    cardImage: row.card_image,
    cardAlt: row.card_alt,
    priceKsh: row.price_ksh,
    launchUrl: row.launch_url,
    published: row.published,
  }
}

export function parseAppRow(r: Record<string, unknown>): AppRow {
  return {
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    brand_name: String(r.brand_name ?? ''),
    aliases: (r.aliases as string[]) ?? [],
    logo: String(r.logo ?? ''),
    card_hue: (r.card_hue as string[]) ?? [],
    job: String(r.job ?? ''),
    description: String(r.description ?? ''),
    audience: String(r.audience ?? ''),
    sector: String(r.sector ?? ''),
    does: (r.does as string[]) ?? [],
    featured: Boolean(r.featured),
    image: String(r.image ?? ''),
    alt: String(r.alt ?? ''),
    card_image: String(r.card_image ?? ''),
    card_alt: String(r.card_alt ?? ''),
    price_ksh: r.price_ksh == null ? null : Number(r.price_ksh),
    launch_url: r.launch_url == null ? null : String(r.launch_url),
    published: Boolean(r.published),
    created_at: r.created_at as Date,
    updated_at: r.updated_at as Date,
  }
}