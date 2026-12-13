import { createApp, toWebHandler } from 'h3';
import { createJiti } from 'jiti';

const jiti = createJiti(import.meta.url);
const handler = await jiti.import('../server/api/portfolioAgent.post.ts', { default: true });
const app = createApp();
app.use('/api/portfolioAgent', handler);
const request = toWebHandler(app);

export async function postPortfolioAgent(body) {
  const response = await request(new Request('http://localhost/api/portfolioAgent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }));
  return { statusCode: response.status, body: await response.json() };
}
