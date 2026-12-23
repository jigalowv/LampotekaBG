export default {
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/roll') {
      return Response.json({ value: Math.floor(Math.random() * 6) + 1 });
    }
    return new Response('Не найдено', { status: 404 });
  },
};
