import { type INestApplication } from '@nestjs/common';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Maritime Recruitment Platform API')
    .setDescription('Modular REST API for Maritime Recruitment Platform (Phase 0 Foundation)')
    .setVersion('0.1.0')
    .addTag('Health', 'Service and database health probes')
    .build();

  return SwaggerModule.createDocument(app, config);
}
