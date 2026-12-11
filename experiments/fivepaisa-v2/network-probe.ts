const endpoint="https://Openapi.5paisa.com/VendorsAPI/Service1.svc/GetAccessToken";
for(const [name,headers] of [["default",[]],["production",["-H","Accept: application/json"]],["sdk",["-H","Accept: application/json","-A","python-requests/2.32.5"]]] as const){
 const p=Bun.spawn(["curl","--silent","--max-time","20","--output","/dev/null","--write-out","%{http_code}","-H","Content-Type: application/json",...headers,"--data","{}",endpoint],{env:{...process.env,HTTPS_PROXY:"",https_proxy:"",ALL_PROXY:"",all_proxy:""},stdout:"pipe",stderr:"ignore"});
 const status=(await new Response(p.stdout).text()).trim();
 console.log(name+" status="+status+" exit="+await p.exited);
}
