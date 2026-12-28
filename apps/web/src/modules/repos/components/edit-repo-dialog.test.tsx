import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { reposService } from '../services/repos.service';
import { EditRepoDialog } from './edit-repo-dialog';

vi.mock('../services/repos.service', () => ({ reposService: { update: vi.fn() } }));

const REPO = { id: 'r-1', name: 'feat/x', slug: 'feat-x' };

const submitName = async (name: string) => {
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <EditRepoDialog repo={REPO} />
    </QueryClientProvider>,
  );
  await user.click(screen.getByRole('button', { name: 'Edit name' }));
  const input = screen.getByLabelText('Repository name');
  expect(input).toHaveValue('feat/x');
  await user.clear(input);
  if (name) await user.type(input, name);
  await user.click(screen.getByRole('button', { name: 'Save' }));
};

describe('EditRepoDialog', () => {
  beforeEach(() => {
    vi.mocked(reposService.update).mockReset();
  });

  it('saves the trimmed name and closes', async () => {
    vi.mocked(reposService.update).mockResolvedValue({ ...REPO, name: 'feat/y' });
    await submitName(' feat/y ');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(reposService.update).toHaveBeenCalledWith('r-1', { name: 'feat/y' });
  });

  it('rejects a blank name', async () => {
    await submitName('');
    expect(screen.getByRole('alert')).toHaveTextContent('This field is required.');
    expect(reposService.update).not.toHaveBeenCalled();
  });

  it('closes without a request when the name is unchanged', async () => {
    await submitName('feat/x');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(reposService.update).not.toHaveBeenCalled();
  });

  it('stays open when the request fails', async () => {
    vi.mocked(reposService.update).mockRejectedValue(new Error('nope'));
    await submitName('feat/y');
    expect(await screen.findByText('Unable to edit repository')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
