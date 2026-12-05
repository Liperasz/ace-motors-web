import { API_URL, MAILPIT_URL } from './env';

// falha logo, com uma mensagem clara, quando a api ou o Mailpit não estão no ar
export default async function globalSetup(): Promise<void> {
  const services = [
    { name: 'API', url: `${API_URL}/products?size=1` },
    { name: 'Mailpit', url: `${MAILPIT_URL}/messages?limit=1` },
  ];

  for (const service of services) {
    const ok = await fetch(service.url)
      .then((response) => response.ok)
      .catch(() => false);

    if (!ok) {
      throw new Error(
        `${service.name} fora do ar em ${service.url}. Suba a api com ` +
          '"docker compose --profile full up -d --build" no repositório ace-motors.',
      );
    }
  }
}
