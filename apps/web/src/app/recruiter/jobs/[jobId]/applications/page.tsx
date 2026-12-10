import { RecruiterPipelineView } from '../../../../../components/jobs/recruiter-pipeline-view';

export default async function RecruiterJobPipelinePage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { jobId } = await params;
  return <RecruiterPipelineView jobId={jobId} />;
}
