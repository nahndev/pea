import { $createParagraphNode, $getRoot, $isParagraphNode, createEditor } from 'lexical';
import { describe, expect, it } from 'vitest';
import { $appendTemplateText, $isTemplatePlaceholderNode, findPlaceholderToken, TemplatePlaceholderNode } from './template-placeholder-node';

describe('findPlaceholderToken', () => {
  it('finds the first known placeholder', () => {
    expect(findPlaceholderToken('{{nope}} [{{ title }}]')).toEqual({ start: 10, end: 21, placeholder: 'title' });
    expect(findPlaceholderToken('{{nope}}')).toBeNull();
  });
});

describe('$appendTemplateText', () => {
  it('turns known placeholders into blocks and gives the same text back', () => {
    const editor = createEditor({ nodes: [TemplatePlaceholderNode], onError: (error) => { throw error; } });
    const text = '[Bug] {{title}}\n\n**Subject** {{nope}}\n{{subject}}';

    editor.update(
      () => {
        const paragraph = $createParagraphNode();
        $appendTemplateText(paragraph, text);
        $getRoot().append(paragraph);
      },
      { discrete: true },
    );

    editor.getEditorState().read(() => {
      expect($getRoot().getTextContent()).toBe(text);
      const paragraph = $getRoot().getFirstChild();
      const blocks = $isParagraphNode(paragraph) ? paragraph.getChildren().filter($isTemplatePlaceholderNode) : [];
      expect(blocks.map((node) => node.getTextContent())).toEqual(['{{title}}', '{{subject}}']);
    });
  });
});
