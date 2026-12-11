import { exchange } from "./exchange";

const checks = [
  { name: "funds", path: "/V4/Margin", field: "EquityMargin" },
  { name: "holdings", path: "/V3/Holding", field: "Data" },
  { name: "positions", path: "/V2/NetPositionNetWise", field: "NetPositionDetail" },
] as const;

async function main() {
  const apiKey = process.env.FIVEPAISA_API_KEY;
  const encryptionKey = process.env.FIVEPAISA_ENCRYPTION_KEY;
  const userId = process.env.FIVEPAISA_USER_ID;
  const apiUid = process.env.FIVEPAISA_API_UID;
  const requestToken = process.env.FIVEPAISA_REQUEST_TOKEN;
  if (!apiKey || !encryptionKey || !userId || !apiUid || !requestToken) {
    console.error("Live check requires 5Paisa credentials and a fresh RequestToken in the test runtime.");
    return 1;
  }

  const transport: typeof fetch = (input, init) =>
    fetch(input, { ...init, redirect: "error", signal: AbortSignal.timeout(15000) });

  let session: Awaited<ReturnType<typeof exchange>>;
  try {
    session = await exchange({ apiKey, encryptionKey, userId }, requestToken, transport);
  } catch {
    console.log("authentication: FAIL");
    return 1;
  }
  console.log("authentication: PASS");

  const results = await Promise.all(checks.map(async ({ name, path, field }) => {
    try {
      const response = await transport("https://openapi.5paisa.com/VendorsAPI/Service1.svc" + path, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: "Bearer " + session.accessToken,
          "5Paisa-API-Uid": apiUid,
        },
        body: JSON.stringify({ head: { key: apiKey }, body: { ClientCode: session.clientCode } }),
      });
      const data = await response.json();
      const status = data?.body?.Status ?? data?.head?.status ?? data?.head?.Status;
      const passed = response.ok && (status === 0 || status === "0" || status === undefined) &&
        Array.isArray(data?.body?.[field]);
      return { name, passed };
    } catch {
      return { name, passed: false };
    }
  }));

  for (const { name, passed } of results) console.log(name + (passed ? ": PASS" : ": FAIL"));
  return results.every(({ passed }) => passed) ? 0 : 1;
}

main().then((code) => { process.exitCode = code; }).catch(() => {
  console.error("Live check failed.");
  process.exitCode = 1;
});
