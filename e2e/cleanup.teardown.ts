import { test as teardown } from '@playwright/test';
import { existsSync } from 'node:fs';
import { apiAs } from './support/api';
import { AUTH } from './support/env';
import { clientAccount } from './support/session';

// desativa o cliente da rodada (a api apaga os dados pessoais depois de 30 dias)
teardown('deactivates the client account of this run', async () => {
  if (!existsSync(AUTH.clientAccount)) {
    return;
  }

  const account = clientAccount();
  const client = await apiAs(account.email, account.password);

  await client.delete('/me');
  await client.dispose();
});
