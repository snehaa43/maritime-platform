import { LandingAuthLayout } from '../../components/auth/landing-shell';
import { VerifyOtpForm } from '../../components/auth/verify-otp-form';

export default function VerifyOtpPage() {
  return (
    <LandingAuthLayout activePath="/verify-otp">
      <VerifyOtpForm />
    </LandingAuthLayout>
  );
}
