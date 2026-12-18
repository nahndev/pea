'use client';

import { useTodoTagMutations, useTodoTags } from '../hooks/use-todos';
import { TODO_TAG_COLOR_PRESETS } from '../todos.constants';
import { TodoTagAddForm } from './todo-tag-add-form';
import { TodoTagItem } from './todo-tag-item';

/** `#name` in a todo title takes the color of its tag; tags do not filter */
export function TodoTagsPanel() {
  const { tags } = useTodoTags();
  const { add, update } = useTodoTagMutations();

  return (
    <aside aria-label="Tags" className="flex w-full shrink-0 flex-col gap-2 md:w-60">
      <h2 className="px-2 text-xs font-medium text-muted-foreground">Tags</h2>
      {tags.length > 0 ? (
        <ul className="flex flex-col gap-1">
          {tags.map((tag) => (
            <li key={tag.id}>
              <TodoTagItem tag={tag} onUpdate={(input) => update(tag.id, input)} />
            </li>
          ))}
        </ul>
      ) : null}
      <TodoTagAddForm defaultColor={TODO_TAG_COLOR_PRESETS[tags.length % TODO_TAG_COLOR_PRESETS.length]} onAdd={add} />
    </aside>
  );
}
