# Todos

Menu **Personal → Todos** (`/todos`, permission `manager:todo`): a personal todo list, ported from the `tomato`
todo feature. A todo belongs to the user who created it, and only they see it. A todo is created fast from one line
of text whose date/time words are detected.

## Model

| Table       | Content                                                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `todos`     | `owner_id` (FK to `users`, cascade), `raw` (the line as typed), `title` (`raw` without its time info), `start_at`, `completed_at` (set when completed) |
| `todo_tags` | `owner_id` (FK to `users`, cascade), `name` (lowercase, without `#`, unique per owner), `color` (`#rrggbb`, default `#64748b`)  |

A todo has no tag column: its tags are the `#name` words of its title, matched to the owner's tags by name.

## API

Every route works on the current user's own todos and tags; another user's todo is `404`.

| Route                          | Does                                                                                                     |
| ------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `GET /rest/todos?from&to`      | Todos started, created or completed in `[from, to)` plus every open todo; by `start_at` (none last), then `created_at` |
| `GET /rest/todos/history?before&limit&offset` | `Paginated<TodoView>` completed before `before`, latest first                            |
| `POST /rest/todos`             | `{ raw, title, startAt? }`                                                                               |
| `PATCH /rest/todos/:id`        | `{ isCompleted?, raw?, title?, startAt? }`; `startAt: null` clears it                                    |
| `DELETE /rest/todos/:id`       | `204`                                                                                                    |
| `GET /rest/todo-tags`          | Tags by name                                                                                             |
| `POST /rest/todo-tags`         | `{ name, color }`: `#Design` → `design`, `#ABC` → `#aabbcc`                                              |
| `PATCH /rest/todo-tags/:id`    | `{ name?, color? }`; renaming does not change titles: `#old` todos lose the color                        |

Errors: `400 BAD_REQUEST` (`to` not after `from`), `404 TODO_NOT_FOUND` / `TODO_TAG_NOT_FOUND`,
`409 TODO_COMPLETED` (editing a completed todo without reopening it), `409 TODO_TAG_ALREADY_EXISTS`.

## Web

`modules/todos`, `TodoView`:

- Header: `Today`, the date, `done of total` for today. `N` (outside a field) focuses the quick add.
- Board (`TodoBoard`): open todos in `In progress` (start time has come), `Today` (later today or no start time) and
  `Upcoming` (from tomorrow), then the quick add (`Enter` saves; the parsed start time is shown before the hint). A
  row shows `Started 5 minutes ago`, the start time or `No start time`. A started todo is highlighted with a spinner;
  when several are started, the ones started earlier turn red.
- Double click an open todo to edit it in place (`Enter` / blur saves, `Esc` cancels; relative words keep the meaning
  they had at creation). The delete button asks for confirmation. Completed todos can only be reopened or deleted.
- History (`TodoHistory`): completed todos by day, latest first; today's come from the board query, older ones from
  `/todos/history`, 20 at a time, loaded when the end of the list is in view.
- Tags panel: color picker (presets, native picker, hex; saved as it changes) and `#name` (double click to rename),
  then `Add tag`. Tags color the `#name` words of titles; they do not filter.
- The page refreshes itself when a start time comes and at midnight. Errors of the actions are shown as toasts.

### Title parsing (`time-parser.ts`, `todo-title.ts`)

- The title editor is a single-line Lexical editor highlighting time info and tags.
- Tags (`#` + letters, digits, `_` or `-`, not after a letter or digit) are blanked before the time is read, so
  `#today` is a tag. They stay in the title.
- Time info: a date `dd/mm`, `dd-mm`, `dd/mm/yy(yy)`; a time `12:20`, `3pm`, `9:05am`; the words `today`,
  `tomorrow`, `yesterday`, `now` and the weekdays (next one, today included); an optional connector (`at`, `on`,
  `by`); an offset after a word or time (`now + 2d`, `3pm - 15m`; units `m`, `h`, `d`, `w` and their long forms).
- Without an explicit time the current time is used; invalid dates are ignored; a title made only of time info is
  kept as is.
