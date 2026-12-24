import { networkInterfaces } from "node:os";
import { afterEach, expect, test, vi } from "vitest";
import { siteOrigins } from "@/lib/dev-network";

vi.mock("node:os", () => ({ networkInterfaces: vi.fn() }));
vi.mocked(networkInterfaces).mockReturnValue({
  lo0: [{ family: "IPv4", internal: true, address: "127.0.0.1" }],
  en0: [
    { family: "IPv6", internal: false, address: "fe80::1" },
    { family: "IPv4", internal: false, address: "192.168.1.100" },
  ],
} as unknown as ReturnType<typeof networkInterfaces>);

afterEach(() => vi.unstubAllEnvs());

test("in development, this computer's network address counts as the site", () => {
  vi.stubEnv("NODE_ENV", "development");
  expect(siteOrigins("http://localhost:3000")).toEqual([
    "http://localhost:3000",
    "http://192.168.1.100:3000",
  ]);
});

test("in production, only the site's own address does", () => {
  vi.stubEnv("NODE_ENV", "production");
  expect(siteOrigins("https://example.com/")).toEqual(["https://example.com"]);
});
