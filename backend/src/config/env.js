import 'dotenv/config';
import { z } from 'zod';

const optionalUrl = z.preprocess(
  value => value === '' ? undefined : value,
  z.string().url().optional()
);

const optionalSecret = z.preprocess(
  value => value === '' ? undefined : value,
  z.string().min(20).optional()
);

const optionalCredential = z.preprocess(
  value => value === '' ? undefined : value,
  z.string().min(16).optional()
);

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(0),
  FRONTEND_ORIGINS: z.string().default(
    'http://127.0.0.1:8080,http://localhost:8080'
  ),
  SUPABASE_URL: optionalUrl,
  SUPABASE_SECRET_KEY: optionalSecret,
  SUPABASE_PUBLISHABLE_KEY: optionalCredential,

  MEDIA_AUTH_ENABLED: z.enum(['true', 'false']).default('false'),
  MEDIA_PUBLISH_USER: z.string().default(''),
  MEDIA_PUBLISH_PASSWORD: optionalCredential,
  MEDIA_READ_USER: z.string().default(''),
  MEDIA_READ_PASSWORD: optionalCredential
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid backend environment:', parsed.error.flatten());
  process.exit(1);
}

const values = parsed.data;

if (Boolean(values.SUPABASE_URL) !== Boolean(values.SUPABASE_SECRET_KEY)) {
  throw new Error('SUPABASE_URL and SUPABASE_SECRET_KEY must be configured together.');
}

const mediaCredentials = [
  values.MEDIA_PUBLISH_USER,
  values.MEDIA_PUBLISH_PASSWORD,
  values.MEDIA_READ_USER,
  values.MEDIA_READ_PASSWORD
];

if (values.MEDIA_AUTH_ENABLED === 'true' &&
    mediaCredentials.some(value => !value)) {
  throw new Error('Media authentication requires separate publish and read credentials.');
}

if (values.MEDIA_PUBLISH_USER &&
    values.MEDIA_PUBLISH_USER === values.MEDIA_READ_USER) {
  throw new Error('Media publish and read usernames must be different.');
}

export const config = {
  nodeEnv: values.NODE_ENV,
  port: values.PORT,
  trustProxyHops: values.TRUST_PROXY_HOPS,
  frontendOrigins: values.FRONTEND_ORIGINS.split(',')
    .map(value => value.trim())
    .filter(Boolean),
  supabaseUrl: values.SUPABASE_URL,
  supabaseSecretKey: values.SUPABASE_SECRET_KEY,
  supabasePublishableKey: values.SUPABASE_PUBLISHABLE_KEY,

  mediaAuthEnabled: values.MEDIA_AUTH_ENABLED === 'true',
  mediaPublishUser: values.MEDIA_PUBLISH_USER,
  mediaPublishPassword: values.MEDIA_PUBLISH_PASSWORD,
  mediaReadUser: values.MEDIA_READ_USER,
  mediaReadPassword: values.MEDIA_READ_PASSWORD
};
