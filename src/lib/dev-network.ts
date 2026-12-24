import { networkInterfaces } from "node:os";

/**
 * This computer's own addresses on the home or office network, so a phone or tablet can open the
 * site while it's being developed. Always empty in production.
 */
export function devAddresses(): string[] {
  if (process.env.NODE_ENV !== "development") return [];
  return Object.values(networkInterfaces())
    .flatMap((addresses) => addresses ?? [])
    .filter(({ family, internal }) => family === "IPv4" && !internal)
    .map(({ address }) => address);
}

/** The site's own address, and in development the same port at each of this computer's addresses. */
export function siteOrigins(site: string): string[] {
  const { origin, protocol, port } = new URL(site);
  const suffix = port && `:${port}`;
  return [origin, ...devAddresses().map((address) => `${protocol}//${address}${suffix}`)];
}
