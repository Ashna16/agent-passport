import { Auth0Client } from "@auth0/nextjs-auth0/server";

let client: Auth0Client | null = null;

export function isAuth0Configured() {
  return Boolean(
    process.env.AUTH0_DOMAIN &&
      process.env.AUTH0_CLIENT_ID &&
      process.env.AUTH0_CLIENT_SECRET &&
      process.env.AUTH0_SECRET
  );
}

/** Lazy Auth0 login client — only construct when env is present. */
export function getAuth0() {
  if (!isAuth0Configured()) {
    throw new Error("Auth0 is not configured. Fill AUTH0_* in .env.local");
  }
  if (!client) {
    client = new Auth0Client();
  }
  return client;
}
