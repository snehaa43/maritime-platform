import { LandingAuthLayout } from '../../components/auth/landing-shell';
import { LoginAndSessionPanel } from '../../components/auth/login-and-session-panel';

export default function LoginPage() {
  return (
    <LandingAuthLayout activePath="/login">
      <LoginAndSessionPanel />
    </LandingAuthLayout>
  );
}
