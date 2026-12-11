const base = "https://openapi.5paisa.com/VendorsAPI/Service1.svc";

for (const endpoint of ["GetAccessToken", "TOTPLogin"]) {
  try {
    const response = await fetch(base + "/" + endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: "{}",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    const data: unknown = await response.json().catch(() => null);
    const jsonObject = typeof data === "object" && data !== null && !Array.isArray(data);
    console.log(endpoint + " HTTP " + response.status + " JSON object: " + jsonObject);
    if (!response.ok || !jsonObject) process.exitCode = 1;
  } catch {
    console.log(endpoint + " connectivity check failed");
    process.exitCode = 1;
  }
}
