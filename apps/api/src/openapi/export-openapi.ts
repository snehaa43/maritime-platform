import 'reflect-metadata';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Test } from '@nestjs/testing';
import { API_FEATURE_MODULES, configureAppPipeline } from '../app-bootstrap';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';
import { createOpenApiDocument } from './openapi-document';

async function exportOpenApi(): Promise<void> {
  const moduleRef = await Test.createTestingModule({
    imports: [PrismaModule, ...API_FEATURE_MODULES],
  })
    .overrideProvider(PrismaService)
    .useValue({
      checkHealth: () => Promise.resolve(true),
    })
    .compile();

  const app = moduleRef.createNestApplication();
  configureAppPipeline(app);
  await app.init();

  try {
    const document = createOpenApiDocument(app);
    const outputPath = resolve(__dirname, '../../openapi.json');
    writeFileSync(outputPath, `${JSON.stringify(document, null, 2)}\n`, 'utf8');
    console.info(`Exported OpenAPI specification to ${outputPath}`);
  } finally {
    await app.close();
  }
}

exportOpenApi().catch((error: unknown) => {
  console.error('Failed to export OpenAPI specification:', error);
  process.exit(1);
});
