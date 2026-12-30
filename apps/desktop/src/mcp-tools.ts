/** An API route served as a tool; its input comes from the OpenAPI document */
export interface ApiTool {
  name: string;
  description: string;
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  /** As in the OpenAPI document, without `/rest` */
  path: string;
}

const get = (name: string, path: string, description: string): ApiTool => ({ name, description, method: 'GET', path });
const post = (name: string, path: string, description: string): ApiTool => ({ name, description, method: 'POST', path });
const patch = (name: string, path: string, description: string): ApiTool => ({ name, description, method: 'PATCH', path });
/** The user confirms each call in the app */
const remove = (name: string, path: string, description: string): ApiTool => ({ name, description, method: 'DELETE', path });

/** Users, groups, passwords and platform tokens are left out on purpose */
export const API_TOOLS: ApiTool[] = [
  get('list_repos', '/repos', 'List the repositories, most recently analysed first.'),
  get('get_repo', '/repos/{idOrSlug}', 'Get one repository.'),
  post('create_repo', '/repos', 'Create a repository.'),
  patch('update_repo', '/repos/{idOrSlug}', 'Rename a repository.'),
  remove('delete_repo', '/repos/{idOrSlug}', 'Delete a repository with its analyses. The user must confirm in Pea.'),

  get('list_repo_analyses', '/repos/{idOrSlug}/analyses', 'List the analyses of a repository for one schema (default API).'),
  get('get_metric_trend', '/repos/{idOrSlug}/metrics/trend', 'Get metric values over the latest analyses of a repository. "pick" adds series as "<metricId>:<subjectUuid>".'),
  get('get_analysis', '/analyses/{id}', 'Get an analysis with its result status.'),
  post('rerun_analysis', '/analyses/{analysisId}/results', 'Run an analysis again on its stored log file, with the current rules.'),
  remove('delete_analysis', '/analyses/{id}', 'Delete an analysis. The user must confirm in Pea.'),
  get('list_analysis_issues', '/analyses/{analysisId}/issues', 'List the issues found by an analysis; filter by status, severity or rule type.'),
  get('get_issue', '/issues/{id}', 'Get the details of one issue.'),
  patch('update_issue_status', '/issue-subjects/{id}', 'Change the status of an issue. "id" is "issueSubject.id" of the issue, not the id of the issue.'),
  get('list_analysis_metrics', '/analyses/{analysisId}/metrics', 'List the metric results of an analysis and whether their conditions passed.'),
  get('get_analysis_metric_summaries', '/analyses/{analysisId}/metrics/summaries', 'Get the metric summaries of an analysis.'),
  get('list_add_ons', '/add-ons', 'List the add-ons converting other log formats for create_analysis.'),

  get('list_rules', '/rules', 'List the rules that create issues.'),
  post('create_rule', '/rules', 'Create a rule. "config" holds only the limits its type uses; see the same type in list_rules.'),
  patch('update_rule', '/rules/{id}', 'Change the limits or the severity of a rule.'),
  get('list_metrics', '/metrics', 'List the metrics.'),
  patch('update_metric', '/metrics/{id}', 'Change a metric: description, active, shown as card or trend, included and excluded subjects.'),
  get('list_conditions', '/conditions', 'List the conditions metrics must meet.'),
  post('create_condition', '/conditions', 'Create a condition: an analysis fails when the metric matches the operator and threshold.'),
  patch('update_condition', '/conditions/{id}', 'Change or turn off a condition.'),

  get('list_resources', '/resources', 'List the resources: log files jobs read.'),
  post('create_resource', '/resources', 'Create a resource. The file must be in the storage folder of Pea.'),
  patch('update_resource', '/resources/{id}', 'Change a resource.'),
  remove('delete_resource', '/resources/{id}', 'Delete a resource. The user must confirm in Pea.'),
  get('list_jobs', '/jobs', 'List the jobs with their schedules and tasks.'),
  post('create_job', '/jobs', 'Create a job that analyses resources, on cron triggers or when run.'),
  patch('update_job', '/jobs/{id}', 'Change a job. "cronTriggers" and "tasks" replace the current lists.'),
  remove('delete_job', '/jobs/{id}', 'Delete a job. The user must confirm in Pea.'),
  post('run_job', '/job-histories', 'Start a job now.'),
  get('list_job_runs', '/job-histories', 'List the runs of jobs.'),
  get('get_job_run', '/job-histories/{id}', 'Get one run of a job with the result of its tasks.'),

  get('list_todos', '/todos', 'List the todos of the signed-in user.'),
  post('create_todo', '/todos', 'Create a todo. "raw" is the whole line, "title" the same line without its time.'),
  patch('update_todo', '/todos/{id}', 'Change or complete a todo.'),
];
