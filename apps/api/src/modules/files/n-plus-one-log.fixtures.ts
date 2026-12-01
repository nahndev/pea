export interface NPlusOneFixture {
  sql?: string;
  count?: number;
  method?: string;
  route?: string | null;
}

export const nPlusOneLine = ({ sql = 'SELECT t0.id FROM menu_item t0 WHERE t0.id = ?', count = 8, method = 'POST', route = '/api/v2/workflow/create' }: NPlusOneFixture = {}): string =>
  JSON.stringify({
    '@timestamp': '2026-11-27T02:43:49.140Z',
    'http.request.method': method,
    'url.path': route,
    'db.query.text': sql,
    'db.query.count': count,
  });
