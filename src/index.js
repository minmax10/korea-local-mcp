#!/usr/bin/env node
/**
 * korea-local-mcp — a tiny Model Context Protocol (MCP) server for AnswerPick (minmax10.com).
 *
 * Free tools (no key, no wallet):
 *   - get_minmax10_catalog     Read the live OpenAPI catalog: endpoints, params, prices.
 *   - check_endpoint_terms     Call an endpoint unpaid and decode its HTTP 402 x402 terms.
 *
 * Paid / working call:
 *   - call_minmax10_api        Calls any AnswerPick endpoint.
 *       • MINMAX10_API_KEY set  → sends "Authorization: Bearer <key>" (the $19 30-day API Pass).
 *       • no key                → answers with the decoded 402 terms and how to pay (x402 or the Pass).
 *       • X402_PRIVATE_KEY + X402_ALLOW_MAINNET=true → pays per call in USDC on Base via x402 v2.
 *
 * Env:
 *   MINMAX10_BASE_URL   default https://minmax10.com
 *   MINMAX10_API_KEY    optional API Pass key
 *   X402_PRIVATE_KEY    optional 0x… key of a wallet holding USDC on Base (spends real USDC!)
 *   X402_ALLOW_MAINNET  "true" to allow mainnet payments (safety switch)
 *   MINMAX10_TIMEOUT_MS default 20000
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const BASE_URL = (process.env.MINMAX10_BASE_URL || "https://minmax10.com").replace(/\/+$/, "");
const API_KEY = (process.env.MINMAX10_API_KEY || "").trim();
const X402_PRIVATE_KEY = (process.env.X402_PRIVATE_KEY || "").trim();
const X402_ALLOW_MAINNET = /^(1|true|yes)$/i.test(process.env.X402_ALLOW_MAINNET || "");
const TIMEOUT_MS = Number(process.env.MINMAX10_TIMEOUT_MS || 20000);
const UA = "korea-local-mcp/0.1 (+https://github.com/minmax10/korea-local-mcp)";

/** Paid GET endpoints on minmax10.com (the only paths this server will call). */
export const ALLOWED_PATHS = [
  "/api/v1/korea/troubleshooter",
  "/api/v1/korea/visa-jeonse-rules",
  "/api/v1/korea/travel-essentials",
  "/api/v1/korea/exit-pension-telecom",
  "/api/v1/korea/healthcare-insurance",
  "/api/v1/korea/business-sourcing",
  "/api/v1/korea/holidays-business-days",
  "/api/v1/events",
  "/api/v1/events/en",
  "/api/v1/jwks-audit",
];

export const PASS_URL = "https://ansorpick.gumroad.com/l/korea-api-pass";

function decodeBase64Json(value) {
  return JSON.parse(Buffer.from(value, "base64").toString("utf8"));
}

function buildUrl(path, params = {}) {
  if (!ALLOWED_PATHS.includes(path)) {
    throw new Error(`Unknown endpoint "${path}". Allowed: ${ALLOWED_PATHS.join(", ")}`);
  }
  const url = new URL(BASE_URL + path);
  for (const [k, v] of Object.entries(params || {})) {
    if (v === undefined || v === null || v === "") continue;
    url.searchParams.set(k, String(v));
  }
  return url.toString();
}

async function rawFetch(url, headers = {}) {
  const res = await fetch(url, {
    headers: { "user-agent": UA, accept: "application/json", ...headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return res;
}

function summarizeChallenge(challenge) {
  const a = (challenge.accepts || [])[0] || {};
  const bazaar = challenge.extensions?.bazaar;
  return {
    x402Version: challenge.x402Version,
    priceUsd: a.amount ? `$${(Number(a.amount) / 1e6).toFixed(6).replace(/0+$/, "").replace(/\.$/, "")}` : null,
    amountAtomic: a.amount ?? null,
    network: a.network ?? null,
    asset: a.asset ?? null,
    payTo: a.payTo ?? null,
    scheme: a.scheme ?? null,
    maxTimeoutSeconds: a.maxTimeoutSeconds ?? null,
    resource: challenge.resource ?? null,
    exampleRequest: bazaar?.info?.input ?? null,
  };
}

function paymentHowTo(priceUsd) {
  return [
    `This endpoint is paid (x402 v2, USDC on Base). Detected list price: ${priceUsd ?? "see amountAtomic"}.`,
    `Option A — no wallet: buy the $19 Korea Local Data API Pass (30 days, 5,000 requests) at ${PASS_URL}`,
    `   then set MINMAX10_API_KEY=<your key> for this MCP server. Requests send "Authorization: Bearer <key>".`,
    `Option B — pay per call with x402: set X402_PRIVATE_KEY (a Base wallet with USDC) and X402_ALLOW_MAINNET=true,`,
    `   or call the URL yourself with an x402 client (e.g. @x402/fetch, x402.org).`,
    `Docs: ${BASE_URL}/api-access.html · ${BASE_URL}/openapi.json · ${BASE_URL}/.well-known/x402`,
  ].join("\n");
}

/** Free: the live catalog from openapi.json. */
export async function getCatalog() {
  const res = await rawFetch(`${BASE_URL}/openapi.json`);
  if (!res.ok) throw new Error(`openapi.json responded ${res.status}`);
  const doc = await res.json();
  const endpoints = Object.entries(doc.paths || {}).map(([path, ops]) => {
    const op = ops.get || {};
    const info = op["x-payment-info"] || {};
    const proto = info.protocols?.[0]?.x402 || {};
    return {
      method: "GET",
      path,
      operationId: op.operationId,
      summary: op.summary,
      priceUsd: info.price?.amount ? `$${info.price.amount}` : null,
      network: proto.network ?? null,
      params: (op.parameters || [])
        .map((p) => p.$ref?.split("/").pop())
        .filter(Boolean)
        .map((name) => {
          const def = doc.components?.parameters?.[name] || {};
          return { name: def.name, required: Boolean(def.required), description: def.description };
        }),
      resource: proto.resource ?? `${BASE_URL}${path}`,
    };
  });
  return {
    service: doc.info?.title,
    version: doc.info?.version,
    baseUrl: BASE_URL,
    endpoints,
    docs: {
      openapi: `${BASE_URL}/openapi.json`,
      x402Manifest: `${BASE_URL}/.well-known/x402`,
      llmsTxt: `${BASE_URL}/llms.txt`,
      apiAccess: `${BASE_URL}/api-access.html`,
    },
    apiPass: PASS_URL,
    authNote: "No key needed to read this catalog. Calls need an API Pass key (MINMAX10_API_KEY) or x402 payment.",
  };
}

/** Free: decode the 402 terms of one endpoint (no payment, no key). */
export async function checkTerms(path, params = {}) {
  const url = buildUrl(path, params);
  const res = await rawFetch(url);
  if (res.status === 402) {
    const header = res.headers.get("payment-required");
    if (!header) return { url, status: 402, note: "402 without PAYMENT-REQUIRED header", body: (await res.text()).slice(0, 500) };
    const challenge = decodeBase64Json(header);
    return { url, status: 402, terms: summarizeChallenge(challenge), howToPay: paymentHowTo(summarizeChallenge(challenge).priceUsd) };
  }
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text.slice(0, 800);
  }
  return { url, status: res.status, body };
}

/** Working call: API key, x402 payment, or the 402 terms if neither is configured. */
export async function callApi(path, params = {}) {
  const url = buildUrl(path, params);

  if (API_KEY) {
    const res = await rawFetch(url, { authorization: `Bearer ${API_KEY}` });
    const text = await res.text();
    let body;
    try {
      body = JSON.parse(text);
    } catch {
      body = text.slice(0, 2000);
    }
    return {
      url,
      status: res.status,
      auth: "api-key",
      freePass: res.headers.get("x-answerpick-free"),
      body,
    };
  }

  if (X402_PRIVATE_KEY && X402_ALLOW_MAINNET) {
    const { wrapFetchWithPayment, x402Client } = await import("@x402/fetch");
    const { ExactEvmScheme } = await import("@x402/evm/exact/client");
    const { privateKeyToAccount } = await import("viem/accounts");
    const pk = X402_PRIVATE_KEY.startsWith("0x") ? X402_PRIVATE_KEY : `0x${X402_PRIVATE_KEY}`;
    const signer = privateKeyToAccount(pk);
    // First read the 402 challenge to learn the accepted network.
    const probe = await rawFetch(url);
    const header = probe.headers.get("payment-required");
    if (probe.status !== 402 || !header) {
      const text = await probe.text();
      let body;
      try {
        body = JSON.parse(text);
      } catch {
        body = text.slice(0, 2000);
      }
      return { url, status: probe.status, auth: "x402", body };
    }
    const challenge = decodeBase64Json(header);
    const first = (challenge.accepts || [])[0];
    const client = new x402Client().register(first.network, new ExactEvmScheme(signer));
    const fetchWithPay = wrapFetchWithPayment(fetch, client);
    const paid = await fetchWithPay(url, { headers: { "user-agent": UA, accept: "application/json" } });
    const receiptHeader = paid.headers.get("payment-response");
    const text = await paid.text();
    let body;
    try {
      body = JSON.parse(text);
    } catch {
      body = text.slice(0, 2000);
    }
    return {
      url,
      status: paid.status,
      auth: "x402",
      payer: signer.address,
      receipt: receiptHeader ? decodeBase64Json(receiptHeader) : null,
      body,
    };
  }

  // No key, no wallet: show the 402 terms and the two ways to unlock the call.
  const terms = await checkTerms(path, params);
  return {
    url,
    status: terms.status,
    auth: "none",
    paid: false,
    terms: terms.terms ?? null,
    howToPay: terms.howToPay ?? paymentHowTo(null),
    hint:
      X402_PRIVATE_KEY && !X402_ALLOW_MAINNET
        ? "X402_PRIVATE_KEY is set but X402_ALLOW_MAINNET is not true; refusing to spend real USDC silently."
        : "Set MINMAX10_API_KEY (API Pass) or X402_PRIVATE_KEY + X402_ALLOW_MAINNET=true to make this call paid.",
  };
}

const server = new McpServer(
  { name: "korea-local-mcp", version: "0.1.0" },
  {
    instructions:
      "AnswerPick (minmax10.com) Korean local data APIs — 10 x402 endpoints: 7 Korea datasets (troubleshooter, visa & jeonse, travel & emergency, exit & pension, healthcare & insurance, business & sourcing, 2026–2027 holidays & business days) plus survey feeds and a JWKS audit. Start with get_minmax10_catalog (free), inspect prices with check_endpoint_terms (free), then make real calls with call_minmax10_api using an API Pass key or x402 payment.",
  },
);

function jsonResult(value) {
  return { content: [{ type: "text", text: JSON.stringify(value, null, 2) }] };
}

server.registerTool(
  "get_minmax10_catalog",
  {
    title: "Get minmax10.com API catalog",
    description:
      "Free. Returns the live list of AnswerPick (minmax10.com) endpoints with their x402 prices, parameters and docs links — Korean life troubleshooter fixes, visa & jeonse rules, travel & emergency rules, exit/pension/telecom rules, healthcare & insurance rules, business & sourcing pre-check, 2026–2027 holidays & business days, survey feeds and a JWKS audit.",
    inputSchema: {},
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  async () => jsonResult(await getCatalog()),
);

server.registerTool(
  "check_endpoint_terms",
  {
    title: "Check an endpoint's x402 price and terms",
    description:
      "Free. Calls an AnswerPick endpoint without payment and decodes the HTTP 402 x402 payment terms: price in USDC on Base, payTo address, and an example request. Useful before deciding whether a call is worth paying for.",
    inputSchema: {
      endpoint: z.string().describe("Endpoint path, e.g. /api/v1/korea/troubleshooter"),
      params: z.record(z.string()).optional().describe("Optional query parameters, e.g. { q: '3D Secure', limit: '1' }"),
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  async ({ endpoint, params }) => jsonResult(await checkTerms(endpoint, params || {})),
);

server.registerTool(
  "call_minmax10_api",
  {
    title: "Call an AnswerPick endpoint",
    description:
      "Calls a paid AnswerPick endpoint. With MINMAX10_API_KEY set, uses the $19 30-day API Pass (Authorization: Bearer). With X402_PRIVATE_KEY and X402_ALLOW_MAINNET=true, pays per call in USDC on Base. With neither, returns the decoded 402 terms and how to unlock it — no charge.",
    inputSchema: {
      endpoint: z.string().describe("Endpoint path, e.g. /api/v1/korea/troubleshooter"),
      params: z.record(z.string()).optional().describe("Query parameters, e.g. { q: '체류지 변경신고', limit: '3' }"),
    },
    annotations: { readOnlyHint: false, openWorldHint: true },
  },
  async ({ endpoint, params }) => jsonResult(await callApi(endpoint, params || {})),
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error(`korea-local-mcp ready — base ${BASE_URL}${API_KEY ? " · API key set" : ""}${X402_PRIVATE_KEY ? " · x402 key set" : ""}`);
