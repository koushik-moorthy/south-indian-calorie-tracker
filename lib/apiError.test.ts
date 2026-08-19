import { describe, expect, it } from "vitest";
import { apiError, API_ERROR_MESSAGES } from "./apiError";

describe("apiError", () => {
  it("returns a stable typed payload for every mapped code", async () => {
    for (const [code, error] of Object.entries(API_ERROR_MESSAGES)) {
      const response = apiError(400, code as keyof typeof API_ERROR_MESSAGES);

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toEqual({ code, error });
    }
  });

  it("preserves supplied response headers", () => {
    const response = apiError(429, "RATE_LIMITED", {
      headers: { "Retry-After": "60" },
    });

    expect(response.headers.get("Retry-After")).toBe("60");
  });
});
