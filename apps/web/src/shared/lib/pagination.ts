import { PAGE_SIZE } from './pagination.constants';

export const toOffset = (page: number) => (page - 1) * PAGE_SIZE;

export const toPageCount = (total: number) => Math.max(1, Math.ceil(total / PAGE_SIZE));

/** An array value repeats its key, e.g. `dimension=a&dimension=b` */
export function buildHref(pathname: string, params: Record<string, string | number | string[] | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== undefined && item !== '') search.append(key, String(item));
    }
  }
  const query = search.toString();
  return query ? `${pathname}?${query}` : pathname;
}
