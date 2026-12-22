#!/usr/bin/env node
// End-to-end smoke test over MCP stdio against the live minmax10.com API (free calls only).
// Run: npm run smoke
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const transport = new StdioClientTransport({
  command: process.execPath,
  args: [new URL("../src/index.js", import.meta.url).pathname],
  env: { ...process.env, MINMAX10_API_KEY: "", X402_PRIVATE_KEY: "" },
});
const client = new Client({ name: "korea-local-mcp-smoke", version: "0.1.0" });
await client.connect(transport);

const tools = await client.listTools();
console.log("tools:", tools.tools.map((t) => t.name).join(", "));
if (tools.tools.length !== 3) throw new Error("expected 3 tools");

const catalog = await client.callTool({ name: "get_minmax10_catalog", arguments: {} });
const cat = JSON.parse(catalog.content[0].text);
console.log("catalog endpoints:", cat.endpoints.length, "| service:", cat.service, cat.version);
if (cat.endpoints.length < 10) throw new Error("expected at least 10 endpoints in the catalog");
const paths = cat.endpoints.map((e) => e.path).sort();
for (const p of [
  "/api/v1/korea/troubleshooter",
  "/api/v1/korea/visa-jeonse-rules",
  "/api/v1/korea/travel-essentials",
  "/api/v1/korea/exit-pension-telecom",
  "/api/v1/korea/healthcare-insurance",
  "/api/v1/korea/business-sourcing",
  "/api/v1/korea/holidays-business-days",
]) {
  if (!paths.includes(p)) throw new Error(`catalog missing ${p}`);
}

const terms = await client.callTool({
  name: "check_endpoint_terms",
  arguments: { endpoint: "/api/v1/korea/holidays-business-days", params: { year: "2027" } },
});
const t = JSON.parse(terms.content[0].text);
console.log("terms:", t.status, t.terms?.priceUsd, t.terms?.network);
if (t.status !== 402 || t.terms?.amountAtomic !== "10000") throw new Error("unexpected 402 terms");

const call = await client.callTool({
  name: "call_minmax10_api",
  arguments: { endpoint: "/api/v1/korea/troubleshooter", params: { q: "3D Secure", limit: "1" } },
});
const c = JSON.parse(call.content[0].text);
console.log("call without key:", c.status, "auth:", c.auth, "| price:", c.terms?.priceUsd);
if (c.status !== 402 || c.auth !== "none" || !c.howToPay) throw new Error("expected 402 guidance without a key");

await client.close();
console.log("SMOKE OK");
