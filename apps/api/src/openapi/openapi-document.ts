import { type INestApplication } from '@nestjs/common';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Maritime Recruitment Platform API')
    .setDescription('Modular REST API for Maritime Recruitment Platform (Phases 0–5 Prototype)')
    .setVersion('0.2.0')
    .addBearerAuth()
    .addTag('Health', 'Service and database health probes')
    .addTag('Auth', 'Public registration, OTP, password, session, and account linking')
    .addTag('Admin Auth', 'Isolated admin authentication with email OTP, password, and TOTP MFA')
    .addTag('Admin Accounts', 'Admin invites, MFA reset, and account suspension controls')
    .addTag('Admin Portal', 'MFA-gated audit log, user, and company viewers')
    .addTag(
      'Companies',
      'Company onboarding, domain rules, recruiter invites, and verified-company guard',
    )
    .addTag('Storage', 'Signed private download URLs for development storage')
    .addTag('Lookups', 'Database-backed maritime departments, ranks, and vessel types')
    .addTag(
      'Applicant Profile',
      'Owner-only applicant profile, sea service, student mode, and PDF export',
    )
    .addTag('Jobs', 'Public/applicant paginated job search and detail for verified companies')
    .addTag('Recruiter Jobs', 'Verified-company job posting CRUD and pause/close lifecycle')
    .addTag('Applicant Applications', 'One-tap apply, application tracker, and withdrawal')
    .addTag('Recruiter Pipeline', 'Company-scoped applicant pipeline stages, notes, and tags')
    .build();

  return SwaggerModule.createDocument(app, config);
}
