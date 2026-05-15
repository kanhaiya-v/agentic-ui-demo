// Shared auth helper for Custom Tool endpoints called by Lyzr.
//
// Every tool endpoint should call verifyLyzrCall(req) at the top and return
// 401 if it fails. Keeps the verification logic in one place.

import { type NextRequest } from "next/server";

/**
 * Verify the incoming request carries the shared secret Lyzr is configured to
 * send. The secret lives in next-app/.env.local as LYZR_TOOL_SECRET. Returns
 * true only when both sides agree.
 */
export function verifyLyzrCall(req: NextRequest | Request): boolean {
  const expected = process.env.LYZR_TOOL_SECRET;
  if (!expected) {
    // Misconfigured: tool secret not set on our side. Refuse all calls.
    return false;
  }
  const got = req.headers.get("x-lyzr-secret");
  return got === expected;
}
