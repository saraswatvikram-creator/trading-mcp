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

if (process.env.FIVEPAISA_PROXY_URL) {
  try {
    const u = new URL(process.env.FIVEPAISA_PROXY_URL.trim());
    const valid = u.protocol === "https:" && u.hostname === "dc-mum-006.staticip.in" && (!u.port || u.port === "443") && !!u.username && !!u.password;
    console.log("proxy configuration valid="+valid);
    if (valid) {
      const dns = await import("node:dns/promises");
      try { const addresses = await dns.lookup(u.hostname,{all:true}); console.log("proxy DNS resolved="+(addresses.length>0)); } catch { console.log("proxy DNS resolved=false"); }
      const p = Bun.spawn(["curl","--silent","--max-time","15","--output","/dev/null","--write-out","%{http_code}","https://api64.ipify.org"],{env:{...process.env,HTTPS_PROXY:u.href,https_proxy:u.href,NO_PROXY:"",no_proxy:""},stdout:"pipe",stderr:"ignore"});
      const status=(await new Response(p.stdout).text()).trim();
      console.log("proxy independent endpoint status="+(/^\d{3}$/.test(status)?status:"unknown")+" exit="+await p.exited);
    }
  } catch { console.log("proxy configuration valid=false"); }
}
