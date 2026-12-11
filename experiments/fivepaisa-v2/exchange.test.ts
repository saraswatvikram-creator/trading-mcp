import { exchange } from "./exchange";
const credentials = {apiKey:"test-key", encryptionKey:"test-encryption", userId:"test-user"};
function assert(ok: unknown) { if (!ok) throw new Error("Assertion failed"); }
const mock = (status:number, body:string) => (async () => new Response(body,{status})) as typeof fetch;
async function rejects(transport:typeof fetch, expected:string) {
  try { await exchange(credentials,"test-request",transport); } catch(e) { assert(String(e).includes(expected)); return; }
  throw new Error("Expected rejection");
}
async function main() {
  const result = await exchange(credentials,"test-request", (async (url,init) => {
    assert(String(url).endsWith("/GetAccessToken"));
    assert(init?.method === "POST");
    const body = JSON.parse(String(init?.body));
    assert(body.head.Key === credentials.apiKey && body.body.RequestToken === "test-request");
    return Response.json({body:{Message:"Success",AccessToken:"test-access",ClientCode:"test-client"}});
  }) as typeof fetch);
  assert(result.accessToken === "test-access" && result.clientCode === "test-client");
  await rejects(mock(403,"<html>Forbidden</html>"),"HTTP 403");
  await rejects(mock(200,"<html>Forbidden</html>"),"Invalid token response");
  await rejects(mock(200,JSON.stringify({body:{Message:"Failure"}})),"rejected");
  console.log("Four isolated exchange tests passed");
}
main().catch(e => { console.error(e.message); throw e; });
