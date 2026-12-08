import { createDbClient } from './client';

describe('createDbClient', () => {
  it('throws a clear error when connectionString is empty', () => {
    expect(() => createDbClient({ connectionString: '' })).toThrow(
      'DATABASE_URL connection string is required',
    );
  });
});
