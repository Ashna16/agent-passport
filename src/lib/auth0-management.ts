import { ManagementClient } from "auth0";

let management: ManagementClient | null = null;

/** Auth0 Management API — used to simulate member add/remove in the demo. */
export function getAuth0Management() {
  const domain = process.env.AUTH0_DOMAIN;
  const clientId = process.env.AUTH0_M2M_CLIENT_ID;
  const clientSecret = process.env.AUTH0_M2M_CLIENT_SECRET;

  if (!domain || !clientId || !clientSecret) {
    throw new Error(
      "Missing Auth0 M2M credentials. Set AUTH0_DOMAIN, AUTH0_M2M_CLIENT_ID, AUTH0_M2M_CLIENT_SECRET."
    );
  }

  if (!management) {
    management = new ManagementClient({
      domain,
      clientId,
      clientSecret,
    });
  }

  return management;
}

export function isAuth0ManagementConfigured() {
  return Boolean(
    process.env.AUTH0_DOMAIN &&
      process.env.AUTH0_M2M_CLIENT_ID &&
      process.env.AUTH0_M2M_CLIENT_SECRET
  );
}
