const FENCE = /^```/;
const HEADING = /^(#{1,6})\s+(.*)$/;
/** Link, macro and table syntax in Jira wiki */
const SPECIAL_CHARS = /[[\]{}|]/g;

/** Converts the Markdown of the issue export (headings, bold, lists, code blocks, rules) to Jira wiki markup */
export function markdownToJiraWiki(markdown: string): string {
  let isCode = false;
  return markdown
    .split('\n')
    .map((line) => {
      if (FENCE.test(line)) {
        isCode = !isCode;
        return '{noformat}';
      }
      if (isCode) return line;
      if (line === '---') return '----';
      const escaped = line.replace(SPECIAL_CHARS, '\\$&').replace(/\*\*(.+?)\*\*/g, '*$1*');
      const heading = HEADING.exec(escaped);
      return heading ? `h${heading[1].length}. ${heading[2]}` : escaped;
    })
    .join('\n');
}
