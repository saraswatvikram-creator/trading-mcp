// Isolated diagnostic Worker. No production bindings or broker credentials.
export default {
  async fetch(request: Request): Promise<Response> {
    if (new URL(request.url).pathname !== "/health") {
      return new Response("Not found", { status: 404 });
    }

    try {
      const upstream = await fetch(
        "https://Openapi.5paisa.com/VendorsAPI/Service1.svc/GetAccessToken",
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

      return Response.json({
        upstreamStatus: upstream.status,
        format: mediaType.includes("json") ? "json" : isHtml ? "html" : "other",
        cloudflareServer: /cloudflare/i.test(upstream.headers.get("server") ?? ""),
        rayHeaderPresent: upstream.headers.has("cf-ray"),
        challenge: upstream.headers.get("cf-mitigated") === "challenge",
        cloudflareErrorCode: cloudflareError ? Number(cloudflareError[1]) : null,
        ipPolicyMessage: /your ip (?:address )?(?:is )?(?:blocked|denied|not allowed|not whitelisted)/i.test(denialPage),
      });
    } catch {
      return Response.json({ error: "upstream connectivity failed" }, { status: 502 });
    }
  },
};
