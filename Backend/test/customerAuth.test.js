import assert from 'node:assert/strict';
import test from 'node:test';

const { User } = await import('../src/modules/identity/infrastructure/persistence/user.model.js');
const { startCustomerAuth } = await import('../src/modules/identity/application/customerAuth.service.js');

test('startCustomerAuth rejects unknown or inactive customers before issuing an OTP', async (t) => {
  t.mock.method(User, 'findOne', async () => null);
  await assert.rejects(
    () => startCustomerAuth({ identifier: '9876543210', purpose: 'LOGIN' }),
    { code: 'CUSTOMER_NOT_FOUND', status: 404 },
  );
  await assert.rejects(
    () => startCustomerAuth({ identifier: 'nobody@arise.test', purpose: 'PASSWORD_RESET' }),
    { code: 'CUSTOMER_NOT_FOUND', status: 404 },
  );

  t.mock.method(User, 'findOne', async () => ({ role: 'CUSTOMER', status: 'SUSPENDED' }));
  await assert.rejects(
    () => startCustomerAuth({ identifier: '9876543210', purpose: 'LOGIN' }),
    { code: 'FORBIDDEN', status: 403 },
  );

  t.mock.method(User, 'findOne', async () => ({ role: 'CUSTOMER', status: 'DEACTIVATED' }));
  await assert.rejects(
    () => startCustomerAuth({ identifier: '9876543210', purpose: 'LOGIN' }),
    { code: 'UNAUTHORIZED', status: 401 },
  );
});
