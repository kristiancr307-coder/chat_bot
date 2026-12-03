# Módulo 0 — Express AI API Starter

Proyecto del curso **Ingeniería de IA con TypeScript, Express y OpenRouter**.

> Requisitos: Node.js 24 LTS, npm, Git, Visual Studio Code. La instalación inicial requiere internet. NO subir `.env` al repositorio. La API es una base didáctica; todavía no está expuesta a Internet ni tiene autenticación, rate limiting local o gestión empresarial de datos.

## 1. Instalación (PowerShell desde carpeta del repositorio)

```powershell
node -v
npm -v
npm install express@5 zod dotenv openai @openrouter/sdk
npm install -D typescript tsx @types/node @types/express vitest supertest @types/supertest eslint @eslint/js typescript-eslint prettier
Copy-Item .env.example .env
npm run typecheck
npm run lint
npm test
npm run build
npm run dev
```

Las versiones concretas se resuelven al instalar y quedan fijadas en `package-lock.json`. Confirmar `npm ls --depth=0` y registrar los números en `docs/compatibility.md` antes de impartir. Si alguna actualización mayor rompe compatibilidad, fijar versiones compatibles y documentar la decisión.

### Bash

```bash
npm install express@5 zod dotenv openai @openrouter/sdk
npm install -D typescript tsx @types/node @types/express vitest supertest @types/supertest eslint @eslint/js typescript-eslint prettier
cp .env.example .env
npm run typecheck && npm run lint && npm test && npm run build
npm run dev
```

## 2. Laboratorio mock (sin inferencia externa)

En `.env`: `AI_EXECUTION_MODE=mock`.

```powershell
Invoke-RestMethod http://localhost:3000/health
Invoke-RestMethod http://localhost:3000/api/v1/models
Invoke-RestMethod -Uri http://localhost:3000/api/v1/chat -Method Post -ContentType 'application/json' -Body '{"question":"Explica un LLM"}'
```

Resultado esperado: `mode: mock`, `metricsSource: mock`, modelo `mock/educational`, uso de tokens `null`. Son datos simulados, nunca benchmarks.

## 3. OpenRouter remoto (solo modelos gratuitos)

1. Crear clave en https://openrouter.ai/settings/keys y colocarla SOLO en `.env`.
2. Revisar precio y límites en https://openrouter.ai/pricing y el router gratuito en https://openrouter.ai/openrouter/free.
3. Cambiar `.env`: `AI_EXECUTION_MODE=openrouter`, `OPENROUTER_MODEL=google/gemma-4-31b-it:free` (el ID debe terminar en `:free`).
4. Reiniciar servidor con `npm run dev`.
5. Consultar modelos: `npm run models:list` (consulta el catálogo vivo y muestra solo modelos con precios prompt/completion/request iguales a cero y salida text).
6. Prueba SDK oficial: `npm run sdk:probe` (solicitud real; respeta límites de cuota).
7. Probar `/api/v1/chat` con PowerShell como arriba.

`OPENROUTER_MODEL` debe ser un ID concreto vigente del catálogo con sufijo `:free` (el router `openrouter/free` se rechaza con `FREE_MODEL_REQUIRED`). La API verificará tarifas antes de cada petición. Si el modelo deja de figurar como gratuito, responde `FREE_MODEL_UNAVAILABLE` en vez de pasar a pago; elegir otro con `npm run models:list`.

`AI_MAX_TOKENS` (200 por defecto) limita el tamaño de cada respuesta. Muchos modelos gratuitos razonan antes de responder y gastan parte de ese límite: si la respuesta llega vacía (`EMPTY_MODEL_RESPONSE`) o cortada, súbelo en `.env` (por ejemplo `AI_MAX_TOKENS=1000`) y aumenta `REQUEST_TIMEOUT_MS` si el modelo tarda más.

## 4. Ollama local (opcional)

Instalar Ollama siguiendo https://ollama.com/download y ejecutar:

```powershell
ollama pull qwen2.5:0.5b
ollama list
```

Colocar en `.env` `AI_EXECUTION_MODE=local` y `AI_LOCAL_MODEL=qwen2.5:0.5b`; reiniciar la API. Primer uso puede necesitar descargar el modelo y consumir RAM/CPU. Si el modelo no está instalado, la API devuelve error controlado, NO cambia automáticamente a OpenRouter.

## 5. Pruebas, compilación y calidad

```powershell
npm run typecheck
npm run lint
npm test
npm run test:integration
npm run build
npm start
```

No hay consultas remotas en `npm test`. Vitest + Supertest inyecta un proveedor fake. `docs/openapi.json` describe endpoints. CI requiere `package-lock.json`: generar con `npm install` y versionar antes del push.

## 6. Git: ramas y commits sugeridos

```powershell
git init
git switch -c feat/module-0-starter
git add .
git status
git commit -m "feat(m0): bootstrap typescript express ai starter"
```

Crear commits adicionales por API, validación, conexión OpenRouter y pruebas. Nunca agregar `.env` ni claves API.

## 7. Seguridad y límites actuales

- No subir credenciales ni datos sensibles a OpenRouter.
- No exponer esta API directamente a Internet. No tiene auth, quotas propias ni control anti-abuso; se agregan en etapas posteriores.
- No confiar en `requestId` como identidad del usuario.
- En `FREE_ONLY` no usar IDs facturables ni cambiar a un proveedor pago por fallback.
- Timeout en cliente remoto; respuesta sin contenido se trata como error.
- La selección de modelos gratuitos puede cambiar; la ruta mock siempre funciona sin claves.
- OpenAPI documenta el contrato de alto nivel; ampliar esquemas y respuestas a medida que evolucione el curso.

## 8. Problemas frecuentes

- `node` no encontrado: reinstalar Node LTS y abrir una terminal nueva.
- Dependencias faltantes: ejecutar los dos `npm install` anteriores.
- `npm ci` falla: todavía no se generó/commitió `package-lock.json`.
- `KEY_MISSING`: falta `OPENROUTER_API_KEY`.
- `UPSTREAM_RATE_LIMIT` 429: esperar o pasar explícitamente a mock/local; no omitir política gratuita.
- `FREE_ONLY_VIOLATION`: modelo cambió precio, es desconocido o remoto pide pago.
- `LOCAL_UNAVAILABLE`: comprobar `ollama list`, servidor y nombre de modelo.
- `INVALID_JSON` 400: cuerpo JSON mal formado; `VALIDATION_ERROR` 400: `question` no cumple esquema.
- Puertos ocupados: cambiar `PORT` en `.env`.

## 9. Alcance y próximos pasos

En M0 la llamada es directa desde la API y la elección de modo se mantiene mínima. M1 extraerá un `LLMService` tipado; M7 añadirá el Model Gateway y políticas dinámicas. Se conserva el mismo repositorio hasta el M14.
