// Isolated OAuth exchange prototype. No production imports or storage.
export interface Credentials { apiKey: string; encryptionKey: string; userId: string }
export async function exchange(credentials: Credentials, requestToken: string, transport: typeof fetch = fetch) {
  if (!credentials.apiKey || !credentials.encryptionKey || !credentials.userId || !requestToken) throw new Error("Missing required OAuth input");
  const response = await transport("https://Openapi.5paisa.com/VendorsAPI/Service1.svc/GetAccessToken", {
    method: "POST", redirect: "error",
    headers: {"Content-Type":"application/json","Accept":"application/json"},
    body: JSON.stringify({head:{Key:credentials.apiKey},body:{RequestToken:requestToken,EncryKey:credentials.encryptionKey,UserId:credentials.userId}})
  });
  if (!response.ok) throw new Error("Token exchange HTTP " + response.status);
  let data: any;
  try { data = await response.json(); } catch { throw new Error("Invalid token response format"); }
  if ((data?.body?.Message ?? data?.head?.StatusDescription) !== "Success" || typeof data?.body?.AccessToken !== "string" || !data.body.ClientCode) throw new Error("Token exchange rejected");
  return {accessToken:data.body.AccessToken as string,clientCode:String(data.body.ClientCode)};
}
