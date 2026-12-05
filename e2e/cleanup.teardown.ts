import { test as teardown } from '@playwright/test';
import { existsSync, rmSync } from 'node:fs';
import { deactivateClient } from './support/accounts';
import { AUTH } from './support/env';
import { clientAccount } from './support/session';

// desativa o cliente da rodada (a api apaga os dados pessoais depois de 30 dias)
teardown('deactivates the client account of this run', async () => {
  if (existsSync(AUTH.clientAccount)) {
    await deactivateClient(clientAccount());
    // a conta já foi desativada: apaga o arquivo para a próxima rodada não tentar de novo
    rmSync(AUTH.clientAccount);
  }
});
