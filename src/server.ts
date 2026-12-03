import 'dotenv/config';

import { createApp } from './app.js';

import { loadConfig } from './config/env.js';

// 1. Cargar y validar configuración

const config = loadConfig();

// 2. Construir aplicación Express

const app = createApp(config);

// 3. Iniciar servidor HTTP

app.listen(
  config.PORT,
  config.HOST,
  () => {

    console.log('--------------------------------');

    console.log('AI Knowledge Assistant');

    console.log(`Modo: ${config.AI_EXECUTION_MODE}`);

    console.log(
      `Servidor: http://${config.HOST}:${config.PORT}`
    );

    console.log(
      `Swagger UI: http://${config.HOST}:${config.PORT}/docs/`
    );

    console.log('--------------------------------');
  }
);