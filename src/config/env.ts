import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number()
    .int()
    .min(1)
    .max(65535)
    .default(3000),

  // Interfaz de escucha. 127.0.0.1 solo acepta conexiones locales;
  // usar 0.0.0.0 para exponer el servidor (por ejemplo, en un contenedor).
  HOST: z.string()
    .min(1)
    .default('127.0.0.1'),

  AI_EXECUTION_MODE: z.enum([
    'mock',
    'openrouter'
  ]).default('mock'),

  REQUEST_TIMEOUT_MS: z.coerce.number()
    .int()
    .min(1000)
    .max(120000)
    .default(15000),

  // Máximo de tokens que puede generar el modelo en cada respuesta.
  // Muchos modelos gratuitos razonan antes de responder y gastan parte
  // de este límite; súbelo si la respuesta llega vacía o cortada.
  AI_MAX_TOKENS: z.coerce.number()
    .int()
    .min(1)
    .max(8000)
    .default(200),

  OPENROUTER_API_KEY: z.string().optional(),

  OPENROUTER_MODEL: z.string().optional()
});

export type AppConfig = z.infer<typeof envSchema>;

export function loadConfig(
  source: NodeJS.ProcessEnv = process.env
): AppConfig {

  const config = envSchema.parse(source);

  if (config.AI_EXECUTION_MODE === 'openrouter') {

    if (
      !config.OPENROUTER_API_KEY ||
      !config.OPENROUTER_MODEL
    ) {
      throw new Error(
        'Debes configurar OPENROUTER_API_KEY y OPENROUTER_MODEL.'
      );
    }
  }

  return config;
}
