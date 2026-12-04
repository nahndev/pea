import { JIRA_ISSUE_KEY_PATTERN } from '@tomato/constants';
import { Matches } from 'class-validator';

export class JiraIssueParamsDto {
  @Matches(JIRA_ISSUE_KEY_PATTERN)
  key: string;
}
