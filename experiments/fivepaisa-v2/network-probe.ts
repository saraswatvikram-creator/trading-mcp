// Run only from an isolated diagnostic runner. No broker credentials or tokens.
const endpoint = "https://Openapi.5paisa.com/VendorsAPI/Service1.svc/GetAccessToken";
async function probe(proxy?: string) {
  const args = ["curl","--silent","--show-error","--max-time","20","--output","/dev/null","--write-out","%{http_code}","--header","Content-Type: application/json","--data","{}",endpoint];
  // curl reads proxy from environment; never print proxy configuration.
  const env = {...process.env, HTTPS_PROXY:proxy || "", https_proxy:proxy || "", ALL_PROXY:"", all_proxy:"", NO_PROXY:"", no_proxy:""};
  const p = Bun.spawn(args,{env,stdout:"pipe",stderr:"ignore"});
  const status = (await new Response(p.stdout).text()).trim();
  const code = await p.exited;
  console.log((proxy?"proxy":"direct")+" status="+(/^\d{3}$/.test(status)?status:"unknown")+" exit="+code);
}
await probe();
if (process.env.FIVEPAISA_PROXY_URL) await probe(process.env.FIVEPAISA_PROXY_URL);
else console.log("proxy: not configured");
