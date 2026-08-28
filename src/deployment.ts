import * as core from '@actions/core';
import * as github from '@actions/github';

/**
 * GitHub Deployments — the green "Deployed to production" marker on a commit,
 * and the Environments sidebar.
 *
 * ENTIRELY OPT-IN THROUGH PERMISSIONS, decided here rather than through an
 * action input. A workflow that declares `deployments: write` gets markers; one
 * that does not gets a single notice and nothing else. GitHub sets every
 * unlisted permission to `none` when a `permissions:` block exists, so a repo
 * that has not opted in cannot accidentally produce them.
 *
 * There is no pre-flight "may this token do X" API for GITHUB_TOKEN, so the
 * capability is discovered by attempting the call. The catch is deliberately
 * blind to status codes and messages: the refusal shape is not something this
 * action should encode, and ANY failure here means the same thing — no marker.
 *
 * A MARKER MUST NEVER FAIL A RELEASE. The ops record is the thing that matters;
 * this is decoration on top of it. Every function below swallows its errors and
 * says so in the log.
 */

let noticeShown = false;

function skip(reason: string): void {
  if (!noticeShown) {
    core.info(
      `Deployment markers off: ${reason}. Add \`deployments: write\` to the workflow's permissions to enable them.`
    );
    noticeShown = true;
  }
}

/**
 * Create a deployment already marked successful.
 *
 * Created at RECORD time rather than before the deploy, so there is no state
 * where a failed job leaves a deployment stuck reading "in progress" forever --
 * which is worse than no marker, because it looks like work still happening.
 * The cost is no in-progress badge while a deploy runs; the benefit is that a
 * marker existing always means the release was recorded.
 */
export async function markDeployed(options: {
  githubToken: string;
  environment: string;
  ref: string;
  version: string;
  build?: number;
}): Promise<void> {
  const { githubToken, environment, ref, version, build } = options;
  if (!githubToken) return skip('no github-token available');

  const octokit = github.getOctokit(githubToken);
  const { owner, repo } = github.context.repo;
  const description = build === undefined ? `${version}` : `${version} (build ${build})`;

  try {
    const created = await octokit.rest.repos.createDeployment({
      owner,
      repo,
      ref,
      environment,
      description,
      auto_merge: false,
      // Without this GitHub waits for commit statuses that these workflows do
      // not produce, and the deployment never becomes usable.
      required_contexts: [],
      production_environment: environment === 'production',
    });

    // createDeployment answers 202 with a message instead of a deployment when
    // it declines to create one -- a merged branch, a queued request. There is
    // no id to attach a status to in that case.
    if (!('id' in created.data)) {
      core.info(`Deployment not created: ${JSON.stringify(created.data)}`);
      return;
    }

    await octokit.rest.repos.createDeploymentStatus({
      owner,
      repo,
      deployment_id: created.data.id,
      state: 'success',
      description,
      log_url: `${github.context.serverUrl}/${owner}/${repo}/actions/runs/${github.context.runId}`,
    });

    core.info(`Deployment marked: ${environment} ${description}`);
  } catch (error) {
    skip(error instanceof Error ? error.message : String(error));
  }
}
