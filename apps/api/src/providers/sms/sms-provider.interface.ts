export const SMS_PROVIDER = Symbol('SMS_PROVIDER');

export interface SendSmsOtpInput {
  countryCode: string;
  mobileNumber: string;
  otpLength: number;
}

export interface SendSmsOtpResult {
  verificationId: string;
}

export interface ValidateSmsOtpInput {
  verificationId: string;
  code: string;
}

export interface ValidateSmsOtpResult {
  valid: boolean;
  providerStatus: string;
}

export interface ISmsProvider {
  sendOtp(input: SendSmsOtpInput): Promise<SendSmsOtpResult>;
  validateOtp(input: ValidateSmsOtpInput): Promise<ValidateSmsOtpResult>;
}
