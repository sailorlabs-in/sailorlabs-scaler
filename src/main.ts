import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

/** Default port — overridable via the PORT environment variable */
const DEFAULT_PORT = 3000;

/** Path where the Swagger UI will be served */
const SWAGGER_PATH = 'api/v1/docs';

/**
 * Application bootstrap function.
 *
 * Responsibilities:
 *   - Creates the NestJS application using the Express adapter.
 *   - Sets a global route prefix so all endpoints live under `/api/v1/`.
 *   - Configures and mounts the Swagger UI at `/api/v1/docs`.
 *   - Enables graceful shutdown hooks so open connections are drained on SIGTERM.
 *   - Starts listening on the configured port.
 *
 * Why no global validation pipe here?
 *   - We perform manual validation in ConfigService.onModuleInit() using
 *     our own DTOs, so class-validator is not a dependency.
 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    // Use NestJS built-in logger; replace with Pino/Winston in Phase 3 if needed
    logger: ['log', 'warn', 'error', 'debug', 'verbose'],
  });

  // All endpoints are prefixed: /api/v1/health, /api/v1/metrics, etc.
  app.setGlobalPrefix('api/v1');

  // -----------------------------------------------------------------------
  // Swagger / OpenAPI setup
  // -----------------------------------------------------------------------
  const swaggerConfig = new DocumentBuilder()
    .setTitle('SailorScaler')
    .setDescription(
      '**SailorScaler** is a lightweight autoscaling reverse proxy for homelabs.\n\n' +
        'It monitors the Raspberry Pi\'s resource usage and automatically:\n' +
        '1. Detects high CPU / RAM load\n' +
        '2. Wakes the desktop PC via Wake-on-LAN\n' +
        '3. Routes traffic to the desktop\n' +
        '4. Scales back down when load drops\n\n' +
        '### Phase 1 (live)\n' +
        '- `GET /api/v1/health` — liveness probe\n' +
        '- `GET /api/v1/metrics` — real-time system metrics\n\n' +
        '### Phase 2 (stubs)\n' +
        'DockerService, ProxyService, TrafficService, ScalerService, WakeOnLanService, NodeManager, HealthChecker',
    )
    .setVersion('1.0.0')
    .setContact('SailorScaler', '', '')
    .setLicense('MIT', '')
    .addTag('Health', 'Application liveness and readiness probes')
    .addTag('Metrics', 'Real-time system resource metrics (CPU, RAM, network)')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);

  SwaggerModule.setup(SWAGGER_PATH, app, document, {
    swaggerOptions: {
      // Expand all operations by default for easy browsing
      docExpansion: 'list',
      // Show request duration in the UI
      requestInterceptor: undefined,
      // Sort tags alphabetically
      tagsSorter: 'alpha',
      // Sort operations within each tag
      operationsSorter: 'alpha',
      // Persist auth headers across page refreshes (useful when auth is added in Phase 3)
      persistAuthorization: true,
    },
    customSiteTitle: 'SailorScaler API',
    customCss: `
      .swagger-ui .topbar { background-color: #1a1a2e; }
      .swagger-ui .topbar .download-url-wrapper { display: none; }
    `,
  });

  // Allow the process to handle SIGTERM/SIGINT gracefully
  app.enableShutdownHooks();

  const port = Number(process.env['PORT'] ?? DEFAULT_PORT);
  await app.listen(port);

  Logger.log(
    `🚢 SailorScaler is running on http://localhost:${port}/api/v1`,
    'Bootstrap',
  );
  Logger.log(
    `  → Health:  http://localhost:${port}/api/v1/health`,
    'Bootstrap',
  );
  Logger.log(
    `  → Metrics: http://localhost:${port}/api/v1/metrics`,
    'Bootstrap',
  );
  Logger.log(
    `  → Swagger: http://localhost:${port}/${SWAGGER_PATH}`,
    'Bootstrap',
  );
}

void bootstrap();
