import { Suspense } from 'react';
import { LandingAuthLayout } from '../../components/auth/landing-shell';
import { RegisterForm } from '../../components/auth/register-form';

export default function RegisterPage() {
  return (
    <LandingAuthLayout activePath="/register">
      <Suspense fallback={<div className="p-6 text-sm text-[#475569]">...</div>}>
        <RegisterForm />
      </Suspense>
    </LandingAuthLayout>
  );
}
