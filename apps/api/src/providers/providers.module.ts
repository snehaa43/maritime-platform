import { Global, Logger, Module, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NodeEnv } from '@maritime/validation';
import { DevDummyEmailProvider } from './email/dev-dummy-email.provider';
import { EMAIL_PROVIDER } from './email/email-provider.interface';
import { ResendEmailProvider } from './email/resend-email.provider';
import { DevDummySmsProvider } from './sms/dev-dummy-sms.provider';
import { MessageCentralSmsProvider } from './sms/message-central-sms.provider';
import { SMS_PROVIDER } from './sms/sms-provider.interface';

function isDevDummyFallbackEnabled(configService: ConfigService): boolean {
  const nodeEnv = configService.get<string>('NODE_ENV');
  const dummyMode = configService.get<boolean>('DEV_AUTH_DUMMY_MODE') === true;
  const demoAllowed = configService.get<boolean>('ALLOW_DEMO_DEPLOYMENT') === true;
  return dummyMode && (nodeEnv === NodeEnv.Development || demoAllowed);
}

function hasResendCredentials(configService: ConfigService): boolean {
  return Boolean(
    configService.get<string>('RESEND_API_KEY')?.trim() &&
    configService.get<string>('EMAIL_FROM')?.trim(),
  );
}

function hasMessageCentralCredentials(configService: ConfigService): boolean {
  return Boolean(
    configService.get<string>('MESSAGE_CENTRAL_CUSTOMER_ID')?.trim() &&
    configService.get<string>('MESSAGE_CENTRAL_KEY')?.trim(),
  );
}

@Global()
@Module({
  providers: [
    ResendEmailProvider,
    DevDummyEmailProvider,
    MessageCentralSmsProvider,
    DevDummySmsProvider,
    {
      provide: EMAIL_PROVIDER,
      inject: [ConfigService, ResendEmailProvider, DevDummyEmailProvider],
      useFactory: (
        configService: ConfigService,
        resendProvider: ResendEmailProvider,
        devDummyEmailProvider: DevDummyEmailProvider,
      ) =>
        isDevDummyFallbackEnabled(configService) && !hasResendCredentials(configService)
          ? devDummyEmailProvider
          : resendProvider,
    },
    {
      provide: SMS_PROVIDER,
      inject: [ConfigService, MessageCentralSmsProvider, DevDummySmsProvider],
      useFactory: (
        configService: ConfigService,
        messageCentralProvider: MessageCentralSmsProvider,
        devDummySmsProvider: DevDummySmsProvider,
      ) =>
        isDevDummyFallbackEnabled(configService) && !hasMessageCentralCredentials(configService)
          ? devDummySmsProvider
          : messageCentralProvider,
    },
  ],
  exports: [EMAIL_PROVIDER, SMS_PROVIDER],
})
export class ProvidersModule implements OnModuleInit {
  private readonly logger = new Logger(ProvidersModule.name);

  constructor(private readonly configService: ConfigService) {}

  onModuleInit(): void {
    if (!isDevDummyFallbackEnabled(this.configService)) {
      return;
    }

    const dummyOtp = this.configService.get<string>('DEV_DUMMY_OTP_CODE')?.trim() || '123456';
    if (!hasResendCredentials(this.configService)) {
      this.logger.warn(
        `DEV_AUTH_DUMMY_MODE enabled: Email OTPs use DevDummyEmailProvider (dummy code: ${dummyOtp}).`,
      );
    }
    if (!hasMessageCentralCredentials(this.configService)) {
      this.logger.warn(
        `DEV_AUTH_DUMMY_MODE enabled: Phone OTPs use DevDummySmsProvider (dummy code: ${dummyOtp}).`,
      );
    }
  }
}
