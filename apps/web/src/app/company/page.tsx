import { Suspense } from 'react';
import { CompanyWorkspace } from '../../components/company/company-workspace';

export default function CompanyPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#64748B]">...</div>}>
      <CompanyWorkspace />
    </Suspense>
  );
}
