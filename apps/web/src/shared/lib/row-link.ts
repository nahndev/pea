/** Controls inside a row that keep their own click */
export const ROW_LINK_IGNORE_SELECTOR = 'a, button, input, select, textarea, label, [role="checkbox"], [role="switch"], [data-row-link-ignore]';

export type RowLinkAction = 'none' | 'open' | 'open-new-tab';

interface RowClick {
  /** `MouseEvent.button`: 0 main, 1 middle */
  button: number;
  isModified: boolean;
  isOnControl: boolean;
  hasSelection: boolean;
}

/** What a click on a linked row does; selecting text or using a control in the row never opens it */
export function rowLinkAction({ button, isModified, isOnControl, hasSelection }: RowClick): RowLinkAction {
  if (isOnControl || hasSelection || button > 1) return 'none';
  return button === 1 || isModified ? 'open-new-tab' : 'open';
}
