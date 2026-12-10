import { Suspense } from 'react';
import { JobSearchBoard } from '../../components/jobs/job-search-board';

export default function JobsPage() {
  return (
    <Suspense fallback={null}>
      <JobSearchBoard />
    </Suspense>
  );
}
