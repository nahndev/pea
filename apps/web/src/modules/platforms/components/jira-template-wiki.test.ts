import { $createCodeNode } from '@lexical/code-core';
import { $createListItemNode, $createListNode } from '@lexical/list';
import { $createHeadingNode } from '@lexical/rich-text';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';
import { describe, expect, it } from 'vitest';
import { $importMarkdownTemplate, createTemplateEditor } from './jira-template-nodes';
import { jiraTemplateToWiki } from './jira-template-wiki';
import { $createTemplatePlaceholderNode } from './template-placeholder-node';

const VALUES = {
  title: '[Slow API] GET /cart',
  details: 'Takes *5 s*',
  subject: 'SELECT * FROM carts WHERE id = {id}',
  url: 'https://pea.test/analyses/a-1/issues/i-1',
};

const build = (fill: () => void): string => {
  const editor = createTemplateEditor();
  editor.update(fill, { discrete: true });
  return JSON.stringify(editor.getEditorState().toJSON());
};

describe('jiraTemplateToWiki', () => {
  it('writes text formats, colors and escaped placeholder values', () => {
    const description = build(() => {
      const paragraph = $createParagraphNode();
      paragraph.append(
        $createTextNode('Bold ').toggleFormat('bold'),
        $createTextNode('italic').toggleFormat('italic'),
        $createTextNode(' red').setStyle('color: #de350b'),
        $createTextNode(' '),
        $createTemplatePlaceholderNode('details'),
      );
      $getRoot().append(paragraph);
    });

    expect(jiraTemplateToWiki(description, VALUES)).toBe('*Bold* _italic_ {color:#de350b}red{color} Takes \\*5 s\\*');
  });

  it('writes headings, nested lists, code blocks and links', () => {
    const description = build(() => {
      const heading = $createHeadingNode('h2').append($createTemplatePlaceholderNode('title'));
      const nested = $createListNode('number').append($createListItemNode().append($createTextNode('Inner')));
      const list = $createListNode('bullet').append($createListItemNode().append($createTextNode('Outer')), $createListItemNode().append(nested));
      const code = $createCodeNode().append($createTemplatePlaceholderNode('subject'));
      const link = $createParagraphNode().append($createTemplatePlaceholderNode('url'));
      $getRoot().append(heading, list, code, link);
    });

    expect(jiraTemplateToWiki(description, VALUES)).toBe(
      [
        'h2. \\[Slow API\\] GET /cart',
        '* Outer\n*# Inner',
        '{noformat}\nSELECT * FROM carts WHERE id = {id}\n{noformat}',
        `[${VALUES.url}]`,
      ].join('\n\n'),
    );
  });

  it('imports the Markdown of older templates with placeholders as blocks', () => {
    const description = build(() => $importMarkdownTemplate('## {{title}}\n\n- **Rule:** {{rule}}\n- {{url}}'));

    expect(jiraTemplateToWiki(description, { ...VALUES, rule: 'Slow API' })).toBe(
      `h2. \\[Slow API\\] GET /cart\n\n* *Rule:* Slow API\n* [${VALUES.url}]`,
    );
  });

  it('gives null for a Markdown template', () => {
    expect(jiraTemplateToWiki('{{title}}', VALUES)).toBeNull();
  });
});
