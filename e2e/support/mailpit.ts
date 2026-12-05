import { APIRequestContext } from '@playwright/test';
import { MAILPIT_URL } from './env';

interface MailpitSearch {
  messages?: { ID: string; Subject: string; Snippet: string }[];
}

// o envio do e-mail é assíncrono: procura de novo a cada 200 ms por até 10 s
async function latestMessage(request: APIRequestContext, email: string, subject?: string) {
  const query = encodeURIComponent(`to:"${email}"${subject ? ` subject:"${subject}"` : ''}`);

  for (let attempt = 0; attempt < 50; attempt++) {
    const response = await request.get(`${MAILPIT_URL}/search?query=${query}&limit=1`);
    const body = (await response.json()) as MailpitSearch;
    const message = body.messages?.[0];

    if (message) {
      return message;
    }

    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  throw new Error(`Nenhum e-mail chegou no Mailpit para ${email}.`);
}

/** Código de 6 dígitos do e-mail de confirmação mais recente enviado para `email`. */
export async function confirmationCode(request: APIRequestContext, email: string): Promise<string> {
  const message = await latestMessage(request, email);
  const code = message.Snippet.match(/\b(\d{6})\b/)?.[1];

  if (!code) {
    throw new Error(`O e-mail para ${email} não tem um código de 6 dígitos.`);
  }

  return code;
}

/** Link de redefinição de senha do e-mail mais recente enviado para `email`. */
export async function passwordResetLink(
  request: APIRequestContext,
  email: string,
): Promise<string> {
  const message = await latestMessage(request, email, 'Redefinição de senha');
  const full = (await (await request.get(`${MAILPIT_URL}/message/${message.ID}`)).json()) as {
    Text: string;
  };
  const link = full.Text.match(/https?:\/\/\S*reset-password\?token=\S+/)?.[0];

  if (!link) {
    throw new Error(`O e-mail de redefinição para ${email} não tem o link.`);
  }

  return link;
}
