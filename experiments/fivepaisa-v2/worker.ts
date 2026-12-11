// Isolated diagnostic Worker; no production bindings or broker credentials.
export default {
  async fetch(request: Request): Promise<Response> {
    if (new URL(request.url).pathname !== "/health") return new Response("Not found",{status:404});
    try {
      const r = await fetch("https://Openapi.5paisa.com/VendorsAPI/Service1.svc/GetAccessToken",{
        method:"POST",redirect:"manual",headers:{"Content-Type":"application/json","Accept":"application/json"},body:"{}"
      });
      const type = (r.headers.get("content-type") || "").split(";")[0];
      return Response.json({upstreamStatus:r.status,format:type.includes("json")?"json":type.includes("html")?"html":"other"});
    } catch { return Response.json({error:"upstream connectivity failed"},{status:502}); }
  }
};
