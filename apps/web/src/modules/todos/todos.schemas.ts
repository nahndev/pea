import { TODO_TITLE_MAX_LENGTH } from '@tomato/constants';
import { z } from 'zod';

export const todoTitleSchema = z.string().trim().min(1).max(TODO_TITLE_MAX_LENGTH);
