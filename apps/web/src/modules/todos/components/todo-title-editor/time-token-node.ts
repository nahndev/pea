import { type EditorConfig, type LexicalNode, TextNode } from 'lexical';

export class TimeTokenNode extends TextNode {
  $config() {
    return this.config('time-token', { extends: TextNode });
  }

  createDOM(config: EditorConfig) {
    const dom = super.createDOM(config);
    dom.className = 'rounded-sm bg-primary-soft text-primary';
    return dom;
  }
}

export const $createTimeTokenNode = (text: string) => new TimeTokenNode(text);

export const $isTimeTokenNode = (node: LexicalNode | null | undefined): node is TimeTokenNode => node instanceof TimeTokenNode;
