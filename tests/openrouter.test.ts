import request from 'supertest';

import {
  describe,
  expect,
  it,
  vi,
  afterEach
} from 'vitest';

import {
  createApp
} from '../src/app.js';

import {
  generateOpenRouterAnswer
} from '../src/ai/openrouter.js';

import {
  loadConfig
} from '../src/config/env.js';

const config = loadConfig({
  AI_EXECUTION_MODE: 'mock'
});

const app = createApp(config);

describe('Documentación OpenAPI', () => {

  it('expone la especificación JSON', async () => {

    const response = await request(app)
      .get('/openapi.json');

    expect(response.status).toBe(200);

    expect(response.body.openapi)
      .toBe('3.1.0');

    expect(
      response.body.paths['/health']
    ).toBeDefined();

    expect(
      response.body.paths['/api/v1/ask']
    ).toBeDefined();
  });

  it('sirve Swagger UI', async () => {

    const response = await request(app)
      .get('/docs/');

    expect(response.status).toBe(200);

    expect(
      response.headers['content-type']
    ).toContain('text/html');

    expect(response.text)
      .toContain('Swagger UI');
  });

  it('documenta el cuerpo de la petición', async () => {

    const response = await request(app)
      .get('/openapi.json');

    const schema =
      response.body.components.schemas.AskRequest;

    expect(
      schema.required
    ).toContain('question');

    expect(
      schema.properties.question.minLength
    ).toBe(3);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Configuración', () => {

  it('AI_MAX_TOKENS vale 200 por defecto', () => {

    expect(
      loadConfig({ AI_EXECUTION_MODE: 'mock' })
        .AI_MAX_TOKENS
    ).toBe(200);
  });

  it('AI_MAX_TOKENS se lee desde el entorno', () => {

    expect(
      loadConfig({
        AI_EXECUTION_MODE: 'mock',
        AI_MAX_TOKENS: '1000'
      }).AI_MAX_TOKENS
    ).toBe(1000);
  });
});

// Configuración y respuestas simuladas de OpenRouter

const openRouterConfig = loadConfig({
  AI_EXECUTION_MODE: 'openrouter',
  OPENROUTER_API_KEY: 'test-key',
  OPENROUTER_MODEL: 'vendor/model:free',
  AI_MAX_TOKENS: '1000'
});

const catalogResponse = {
  data: [
    {
      id: 'vendor/model:free',
      pricing: { prompt: '0', completion: '0' },
      architecture: {
        input_modalities: ['text'],
        output_modalities: ['text']
      }
    }
  ]
};

function jsonResponse(body: unknown): Response {

  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

describe('OpenRouter — inferencia', () => {

  it('envía AI_MAX_TOKENS en la solicitud al modelo', async () => {

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse(catalogResponse))
      .mockResolvedValueOnce(
        jsonResponse({
          model: 'vendor/model:free',
          choices: [
            {
              message: { content: 'Una API REST es una interfaz.' },
              finish_reason: 'stop'
            }
          ],
          usage: { prompt_tokens: 12, completion_tokens: 8 }
        })
      );

    const result = await generateOpenRouterAnswer(
      '¿Qué es una API REST?',
      openRouterConfig
    );

    expect(result.answer)
      .toBe('Una API REST es una interfaz.');

    expect(result.mode)
      .toBe('openrouter');

    expect(result.usage)
      .toEqual({ promptTokens: 12, completionTokens: 8 });

    expect(fetchMock)
      .toHaveBeenCalledTimes(2);

    const requestInit = fetchMock.mock.calls[1]?.[1];

    const body = JSON.parse(
      String(requestInit?.body)
    ) as { model: string; max_tokens: number; stream: boolean };

    expect(body.model)
      .toBe('vendor/model:free');

    expect(body.max_tokens)
      .toBe(1000);

    expect(body.stream)
      .toBe(false);
  });

  it('avisa cuando el modelo agota el límite de tokens', async () => {

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse(catalogResponse))
      .mockResolvedValueOnce(
        jsonResponse({
          model: 'vendor/model:free',
          choices: [
            {
              message: { content: '' },
              finish_reason: 'length'
            }
          ]
        })
      );

    await expect(
      generateOpenRouterAnswer(
        '¿Qué es una API REST?',
        openRouterConfig
      )
    ).rejects.toMatchObject({
      statusCode: 503,
      code: 'EMPTY_MODEL_RESPONSE',
      message: expect.stringContaining('AI_MAX_TOKENS')
    });
  });
});