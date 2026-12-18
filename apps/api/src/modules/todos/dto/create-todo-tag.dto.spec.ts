import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateTodoTagDto } from './create-todo-tag.dto';
import { UpdateTodoTagDto } from './update-todo-tag.dto';

const parse = (input: object) => {
  const dto = plainToInstance(CreateTodoTagDto, input);
  return { dto, errors: validateSync(dto) };
};

describe('CreateTodoTagDto', () => {
  it('normalizes the name and the color', () => {
    const { dto, errors } = parse({ name: ' #Design ', color: '#ABC' });

    expect(errors).toHaveLength(0);
    expect(dto).toMatchObject({ name: 'design', color: '#aabbcc' });
  });

  it.each([[''], ['#'], ['two words'], [null], [12], ['a'.repeat(51)]])('rejects the name %j', (name) => {
    expect(parse({ name, color: '#22c55e' }).errors).not.toHaveLength(0);
  });

  it('rejects a missing or invalid color', () => {
    expect(parse({ name: 'design' }).errors).not.toHaveLength(0);
    expect(parse({ name: 'design', color: 'red' }).errors).not.toHaveLength(0);
  });
});

describe('UpdateTodoTagDto', () => {
  it('takes a name, a color or both', () => {
    const rename = plainToInstance(UpdateTodoTagDto, { name: '#UI' });

    expect(validateSync(rename)).toHaveLength(0);
    expect(rename.name).toBe('ui');
    expect(validateSync(plainToInstance(UpdateTodoTagDto, { color: '#22c55e' }))).toHaveLength(0);
    expect(validateSync(plainToInstance(UpdateTodoTagDto, { name: 'two words' }))).not.toHaveLength(0);
  });
});
