// Limit password attempts separately from photo requests.
export default async function handler(request, context) { return context.next(); }
export const config = {
  path: ['/client-area/_login', '/client-area/*/_login'],
  onError: 'fail',
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
