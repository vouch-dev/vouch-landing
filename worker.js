export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);

    // Only the production deploy is indexable. Any other environment
    // (preview, staging, or a missing ENVIRONMENT value) adds noindex.
    if (env.ENVIRONMENT === "production") {
      return response;
    }

    const headers = new Headers(response.headers);
    headers.set("X-Robots-Tag", "noindex, nofollow");

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
