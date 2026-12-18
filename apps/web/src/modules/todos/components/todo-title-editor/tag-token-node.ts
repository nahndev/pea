import { type EditorConfig, type LexicalNode, TextNode } from 'lexical';

export const TAG_TOKEN_ATTRIBUTE = 'data-todo-tag';

export class TagTokenNode extends TextNode {
  $config() {
    return this.config('tag-token', { extends: TextNode });
  }

  createDOM(config: EditorConfig) {
    const dom = super.createDOM(config);
    dom.className = 'rounded-sm bg-muted text-muted-foreground';
    dom.setAttribute(TAG_TOKEN_ATTRIBUTE, '');
    return dom;
  }
}

export const $createTagTokenNode = (text: string) => new TagTokenNode(text);

export const $isTagTokenNode = (node: LexicalNode | null | undefined): node is TagTokenNode => node instanceof TagTokenNode;
