/** Requests never leave the app, so there is only one origin. */
export const siteOrigins = (site: string) => [new URL(site).origin];
