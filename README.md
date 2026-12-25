# korea-local-mcp

[![AnswerPick x402 API on x402-list](https://x402-list.com/badge/answerpick-x402-api.svg?data=uptime)](https://x402-list.com/services/answerpick-x402-api?utm_source=badge&utm_medium=referral&utm_campaign=embed)
[![korea-local-mcp MCP server](https://glama.ai/mcp/servers/minmax10/korea-local-mcp/badges/score.svg)](https://glama.ai/mcp/servers/minmax10/korea-local-mcp)
[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/minmax10/korea-local-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](#license)
[![MCP](https://img.shields.io/badge/MCP-Model%20Context%20Protocol-black)](https://modelcontextprotocol.io)

A tiny **Model Context Protocol (MCP)** server for the [AnswerPick (minmax10.com)](https://minmax10.com) Korean local data APIs.

Connect it to **Claude Desktop, Claude Code, Cursor** or any MCP client and your agent can:

- read the live catalog of endpoints, parameters and prices (free),
- check any endpoint's x402 price and terms without paying (free),
- call any endpoint with a **$19 30-day API key pass** or **pay per call in USDC on Base (x402 v2)** — and when you have neither, get the decoded 402 terms and how to unlock the call.

It is one small ESM file, two dependencies, no build step.

### Try it online before installing

- [korea-local-mcp on Glama](https://glama.ai/mcp/servers/minmax10/korea-local-mcp) — browse the server's tools and check its quality score.
- [MCP Inspector](https://glama.ai/mcp/inspector) — test an MCP server online, no local install.

---

## What is behind it — 10 x402 endpoints on minmax10.com

| Endpoint | Price | What you get |
| --- | --- | --- |
| `GET /api/v1/korea/troubleshooter` | $0.02 | 51 everyday Korean life fixes (3D Secure loops, 본인인증, boiler 외출 mode, trash bags, delivery, subway, taxi, ARC, health insurance, parcels, emergency numbers) — exact Korean button names, 3–5 steps, the exception. `q` (English or Korean), `category` (pay/home/go/admin/daily), `limit` |
| `GET /api/v1/korea/visa-jeonse-rules` | $0.03 | Five foreign-resident reporting duties, the 15-day change-of-residence clock and fine schedule, the F-2-7 points status (80 of 170), and the jeonse deposit chain (registry extract, 확정일자, lease report, HUG, 임차권등기명령). `topic=all\|visa\|jeonse` |
| `GET /api/v1/korea/travel-essentials` | $0.01 | Seoul taxi meters and Incheon Airport stands, eight taxi scam patterns, AREX / limousine / city-terminal cut-offs, the Jeju 20-inch bus luggage rule, T-money and subway fares, 119 / 1339, KTAS and the 90% ER co-pay. `topic=all\|taxi\|airport\|jeju\|transit\|emergency` |
| `GET /api/v1/korea/exit-pension-telecom` | $0.02 | National Pension lump-sum refund (three doors), severance pay, the May tax return, telecom penalties and the emigration certificate, utility close-out, ARC return, exit checklist. `topic=all\|pension\|severance\|tax\|telecom\|bank\|checklist` |
| `GET /api/v1/korea/healthcare-insurance` | $0.02 | NHIS start dates and 2026 premiums, uninsured billing (₩18,840 full clinic consult), hospital receipt boxes and co-pay tiers, certificate caps, pharmacy and night care, traffic-accident insurance (대인배상, 지급보증, direct claim). `topic=all\|nhis\|uninsured\|hospital\|pharmacy\|emergency\|accident` |
| `GET /api/v1/korea/business-sourcing` | $0.03 | Three stop gates (visa statuses and D-8/D-9 thresholds, KC certification tiers, supplier verification), five more gates, 2026 payment fees, the 2027 flat-tax change, the 100-point scorecard. `topic=all\|gates\|payments\|scorecard\|checks` |
| `GET /api/v1/korea/holidays-business-days` | $0.01 | 2026–2027 public and substitute holidays (대체공휴일), closure rules, and a business-day calculator. `year=2026\|2027`, `from`, `to` |
| `GET /api/v1/events` | $0.005 | Full Korean survey / giveaway / event feed. `limit`, `category`, `q` |
| `GET /api/v1/events/en` | $0.003 | English-keyed feed with English category labels and days remaining. `limit`, `category`, `days`, `q` |
| `GET /api/v1/jwks-audit` | $0.002 | Real-time JWKS cache and security audit. `url=<https JWKS url>` |

Unpaid requests answer **HTTP 402** with x402 v2 terms in the `PAYMENT-REQUIRED` header (USDC on Base, `eip155:8453`). Invalid queries return **400** and are not settled. Discovery: [openapi.json](https://minmax10.com/openapi.json) · [/.well-known/x402](https://minmax10.com/.well-known/x402) · [llms.txt](https://minmax10.com/llms.txt) · [api-access.html](https://minmax10.com/api-access.html).

---

## Tools

| Tool | Cost | What it does |
| --- | --- | --- |
| `get_minmax10_catalog` | free | Reads `https://minmax10.com/openapi.json` and returns every endpoint with its price, parameters and docs links. |
| `check_endpoint_terms` | free | Calls an endpoint without paying and decodes the HTTP 402 terms: price in USDC, `payTo`, network, example request. |
| `call_minmax10_api` | pass or x402 | Calls an endpoint. `MINMAX10_API_KEY` → `Authorization: Bearer <key>` (the $19 API Pass). `X402_PRIVATE_KEY` + `X402_ALLOW_MAINNET=true` → pays per call on Base. Neither → returns the 402 terms and how to unlock it, **no charge**. |

---

## Quick start

### 1. Get the code

```bash
git clone https://github.com/minmax10/korea-local-mcp.git
cd korea-local-mcp
npm install        # @modelcontextprotocol/sdk + zod (optional: @x402/fetch + viem)
```

Or run it straight from GitHub with `npx`:

```bash
npx -y github:minmax10/korea-local-mcp
```

### 2. Add it to your MCP client

**Claude Desktop** (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "korea-local": {
      "command": "npx",
      "args": ["-y", "github:minmax10/korea-local-mcp"],
      "env": {
        "MINMAX10_API_KEY": "optional — your $19 API Pass key"
      }
    }
  }
}
```

**Claude Code**

```bash
claude mcp add korea-local -e MINMAX10_API_KEY=... -- npx -y github:minmax10/korea-local-mcp
```

**Cursor** (`.cursor/mcp.json`) — same shape as Claude Desktop:

```json
{
  "mcpServers": {
    "korea-local": {
      "command": "node",
      "args": ["/absolute/path/to/korea-local-mcp/src/index.js"],
      "env": { "MINMAX10_API_KEY": "..." }
    }
  }
}
```

### 3. Try it

> "What Korean data APIs are on minmax10.com?"
> "How much does the Korea troubleshooter endpoint cost?"
> "Search the Korea troubleshooter for 체류지 변경신고."
> "Is 2027-02-08 a business day in Korea? What about the week of 2027-02-05 to 2027-02-15?"

The first two answers are free (catalog + 402 terms). Paid answers need a key or x402.

---

## Pay per call with x402 (copy-paste)

Step 1 — call any endpoint without paying. You get `402 Payment Required` and the exact terms (price, Base USDC asset, `payTo`) in the base64 `PAYMENT-REQUIRED` header:

```bash
curl -s -D - -o /dev/null -A 'curl/8.11.1' \
  'https://minmax10.com/api/v1/korea/holidays-business-days?year=2027' \
  | grep -i '^payment-required:' | cut -d' ' -f2- | tr -d '\r' | base64 -d
echo
```

Step 2 — pay and read the answer (Node 18+, `@x402/fetch` + `viem`, a Base wallet holding USDC):

```bash
npm i @x402/fetch viem
```

```js
// pay.mjs — X402_PRIVATE_KEY=0x… node pay.mjs
import { wrapFetchWithPayment, x402Client } from "@x402/fetch";
import { ExactEvmScheme } from "@x402/evm/exact/client";
import { privateKeyToAccount } from "viem/accounts";

const signer = privateKeyToAccount(process.env.X402_PRIVATE_KEY);          // Base wallet with USDC
const client = new x402Client().register("eip155:8453", new ExactEvmScheme(signer));
const fetchWithPay = wrapFetchWithPayment(fetch, client);

const res = await fetchWithPay("https://minmax10.com/api/v1/korea/holidays-business-days?year=2027");
console.log(res.status, res.headers.get("payment-response"));               // PAYMENT-RESPONSE = settlement receipt
console.log(await res.json());
```

Each call costs $0.002–$0.03 depending on the endpoint — see the table above. The payment is signed locally and settled on Base in USDC; there is no account and no API key. Invalid queries return `400` and are not settled.

---

## Environment variables

| Variable | Default | Meaning |
| --- | --- | --- |
| `MINMAX10_BASE_URL` | `https://minmax10.com` | API base URL. |
| `MINMAX10_API_KEY` | — | **$19 Korea Local Data API Pass** key. Sent as `Authorization: Bearer <key>`; unlocks all ten endpoints for 30 days, up to 5,000 requests. Pass: <https://ansorpick.gumroad.com/l/korea-api-pass> |
| `X402_PRIVATE_KEY` | — | `0x…` private key of a Base wallet holding USDC. Used only for per-call x402 payments. |
| `X402_ALLOW_MAINNET` | — | Must be `true` for the server to spend real USDC via `X402_PRIVATE_KEY`. Safety switch. |
| `MINMAX10_TIMEOUT_MS` | `20000` | Request timeout. |

> ⚠️ `X402_PRIVATE_KEY` with `X402_ALLOW_MAINNET=true` spends **real USDC** on Base mainnet for each call ($0.002–$0.03 each). Use a dedicated low-balance wallet.

No wallet? Either buy the [$19 API Pass](https://ansorpick.gumroad.com/l/korea-api-pass) (30 days / 5,000 requests, key emailed within 24 hours of purchase — reply to your Gumroad receipt with the order ID), or just use the free tools to inspect prices first.

---

## Example tool output

`call_minmax10_api` with no key configured:

```json
{
  "url": "https://minmax10.com/api/v1/korea/troubleshooter?q=3D%20Secure&limit=1",
  "status": 402,
  "auth": "none",
  "paid": false,
  "terms": {
    "x402Version": 2,
    "priceUsd": "$0.02",
    "amountAtomic": "20000",
    "network": "eip155:8453",
    "asset": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    "payTo": "0x0746966a24c6e997463A9C179dd7415cD1af4204",
    "scheme": "exact",
    "resource": { "url": "https://minmax10.com/api/v1/korea/troubleshooter", "...": "..." }
  },
  "howToPay": "This endpoint is paid (x402 v2, USDC on Base) ..."
}
```

With `MINMAX10_API_KEY` set, the same call returns `status: 200`, `auth: "api-key"`, `freePass: "api-key"` and the JSON dataset.

---

## Development

```bash
npm install
npm run smoke      # MCP stdio end-to-end test against live minmax10.com (free calls only)
```

Layout:

```
src/index.js       the whole MCP server (3 tools, ~330 lines)
test/smoke.mjs     stdio client smoke test (get catalog → 402 terms → call without key)
```

Security notes:

- The server only calls the ten paths in `ALLOWED_PATHS`; endpoint strings are validated against that list, so it cannot be pointed at arbitrary URLs.
- No secrets are logged. The API key and wallet key are read from the environment only.
- The data is a snapshot checked 22–23 December 2026 and is general information, not legal, immigration, tax or medical advice.

## Links

- API docs: <https://minmax10.com/api-access.html>
- OpenAPI 3.1: <https://minmax10.com/openapi.json>
- x402 manifest: <https://minmax10.com/.well-known/x402>
- x402-list listing: <https://x402-list.com/services/answerpick-x402-api>
- Glama listing: <https://glama.ai/mcp/servers/minmax10/korea-local-mcp>
- mcpservers.org listing: <https://mcpservers.org/servers/minmax10/korea-local-mcp>
- $19 API Pass: <https://ansorpick.gumroad.com/l/korea-api-pass>
- Contact: eddiehwang125@gmail.com

## License

MIT
