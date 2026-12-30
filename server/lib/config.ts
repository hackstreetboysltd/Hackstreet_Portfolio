import { z } from 'zod'

const ConfigSchema = z.object({
  DATABASE_URL: z.string().min(1).optional(),
  SESSION_SECRET: z.string().min(16).default('dev-only-change-in-production'),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REDIRECT_URI: z.string().url().optional(),
  STAFF_EMAILS: z.string().default(''),
  PAYMENT_PROVIDER: z.enum(['mock', 'paystack']).default('mock'),
  PAYSTACK_SECRET_KEY: z.string().default(''),
  PUBLIC_APP_URL: z.string().url().default('http://localhost:5173'),
  COOKIE_SECURE: z.boolean().default(false),
  EMAILJS_SERVICE_ID: z.string().optional(),
  EMAILJS_TEMPLATE_ID: z.string().optional(),
  EMAILJS_PUBLIC_KEY: z.string().optional(),
  EMAILJS_PRIVATE_KEY: z.string().optional(),
  COMPANY_EMAIL: z.string().email().optional(),
})

export type Config = z.infer<typeof ConfigSchema>

export function loadConfig(): Config {
  const raw = {
    DATABASE_URL: process.env.DATABASE_URL,
    SESSION_SECRET: process.env.SESSION_SECRET?.trim() || undefined,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI: process.env.GOOGLE_REDIRECT_URI,
    STAFF_EMAILS: process.env.STAFF_EMAILS ?? '',
    PAYMENT_PROVIDER: process.env.PAYMENT_PROVIDER ?? 'mock',
    PAYSTACK_SECRET_KEY: process.env.PAYSTACK_SECRET_KEY ?? '',
    PUBLIC_APP_URL:
      process.env.PUBLIC_APP_URL ??
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:5173'),
    COOKIE_SECURE: process.env.NODE_ENV === 'production',
    EMAILJS_SERVICE_ID: process.env.EMAILJS_SERVICE_ID?.trim() || undefined,
    EMAILJS_TEMPLATE_ID: process.env.EMAILJS_TEMPLATE_ID?.trim() || undefined,
    EMAILJS_PUBLIC_KEY: process.env.EMAILJS_PUBLIC_KEY?.trim() || undefined,
    EMAILJS_PRIVATE_KEY: process.env.EMAILJS_PRIVATE_KEY?.trim() || undefined,
    COMPANY_EMAIL: process.env.COMPANY_EMAIL?.trim() || process.env.VITE_COMPANY_EMAIL?.trim() || undefined,
  }
  return ConfigSchema.parse(raw)
}

export function googleOAuthConfig(config: Config) {
  if (!config.GOOGLE_CLIENT_ID || !config.GOOGLE_CLIENT_SECRET || !config.GOOGLE_REDIRECT_URI) {
    return null
  }
  return {
    clientId: config.GOOGLE_CLIENT_ID,
    clientSecret: config.GOOGLE_CLIENT_SECRET,
    redirectUri: config.GOOGLE_REDIRECT_URI,
  }
}

export function staffEmails(config: Config): string[] {
  return config.STAFF_EMAILS.split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
}

export function isStaffEmail(email: string, config: Config): boolean {
  return staffEmails(config).includes(email.trim().toLowerCase())
}