// Isolated diagnostic Worker. No production bindings or broker credentials.
export default {
  async fetch(request: Request, env: { EGRESS?: { fetch: typeof fetch } }): Promise<Response> {
    const { pathname } = new URL(request.url);
    const endpoints = new Map([["/health", "GetAccessToken"], ["/health/totp", "TOTPLogin"], ["/health/margin", "V4/Margin"]]);
    const endpoint = endpoints.get(pathname);
    if (!endpoint) {
      return new Response("Not found", { status: 404 });
    }

    try {
      const outboundFetch = env.EGRESS ? env.EGRESS.fetch.bind(env.EGRESS) : fetch;
      const upstream = await outboundFetch(
        "https://Openapi.5paisa.com/VendorsAPI/Service1.svc/" + endpoint,
        {
          method: "POST",
          redirect: "manual",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: "{}",
        },
      );

      const mediaType = (upstream.headers.get("content-type") ?? "").toLowerCase();
      const isHtml = mediaType.includes("html");
      const denialPage = isHtml && upstream.status === 403 ? await upstream.text() : "";
      const cloudflareError = denialPage.match(
        /(?:error\s+code\s*[: ]\s*|error\s*<[^>]+>\s*)(1006|1007|1008|1009|1010|1012|1015|1020)\b/i,
      );

      const rayId = upstream.headers.get("cf-ray");
      return Response.json({
        endpoint,
        route: env.EGRESS ? "gateway" : "direct",
        upstreamStatus: upstream.status,
        format: mediaType.includes("json") ? "json" : isHtml ? "html" : "other",
        cloudflareServer: /cloudflare/i.test(upstream.headers.get("server") ?? ""),
        observedAt: new Date().toISOString(),
        rayId: rayId && /^[0-9a-f]{16,32}-[A-Z]{3}$/i.test(rayId) ? rayId : null,
        challenge: upstream.headers.get("cf-mitigated") === "challenge",
        cloudflareErrorCode: cloudflareError ? Number(cloudflareError[1]) : null,
        ipPolicyMessage: /your ip (?:address )?(?:is )?(?:blocked|denied|not allowed|not whitelisted)/i.test(denialPage),
      });
    } catch {
      return Response.json({ endpoint, route: env.EGRESS ? "gateway" : "direct", error: "upstream connectivity failed" }, { status: 502 });
    }
  },
};
