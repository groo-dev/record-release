export interface DeploymentResponse {
  deployment: {
    id: string;
    applicationId: string;
    version: string;
    /** Ops allocates one for every release; null only on rows recorded before 2026-08-28. */
    build: number | null;
    environment: string;
    commitHash: string | null;
    commitMessage: string | null;
    gitTag: string | null;
    deployedBy: string;
    deployedAt: string;
    metadata: Record<string, unknown> | null;
    applicationName: string;
  };
}

export interface DryRunResponse {
  dryRun: true;
  version: string;
  build?: number | null;
  environment: string;
  applicationId: string;
  applicationName: string;
}

export interface VersionResponse {
  version: string;
  build?: number | null;
  environment: string;
  deployedAt: string;
  commitHash: string | null;
  deployedBy: string;
}

export interface ErrorResponse {
  error: string;
  code: string;
}

export interface SessionData {
  environment: string;
  version: string;
  build?: number | null;
  applicationName: string;
  apiUrl: string;
  releasePrefix?: string;
  skipGithubRelease: boolean;
  body?: string;
  draft: boolean;
  prerelease: boolean;
  commitHash?: string;
  commitMessage?: string;
  deployedBy?: string;
  config?: ConfigResponse;
}

export interface ConfigResponse {
  secrets: Array<{ name: string; value: string }>;
  variables: Array<{ name: string; value: string }>;
}
