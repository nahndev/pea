import { useEffect } from 'react';
import { TODO_NEW_SHORTCUT } from '../todos.constants';

const isTyping = (target: EventTarget | null) => target instanceof HTMLElement && (target.isContentEditable || Boolean(target.closest('input, textarea, select')));

/** `N` outside a field */
export function useNewTodoShortcut(onNewTodo?: () => void) {
  useEffect(() => {
    if (!onNewTodo) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== TODO_NEW_SHORTCUT || event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      event.preventDefault();
      onNewTodo();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNewTodo]);
}
