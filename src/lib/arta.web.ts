import type { ArtaLogin, ArtaReturn } from "./arta";
import { leaveTo } from "./leave";

const KEY = "edgesimpy.arta";
const PAGE = "/login/arta";

/** Inside a frame of another site, the page of ARTA doesn't open */
export const HAS_ARTA = window.self === window.top;

const written = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
const random = () => written(crypto.getRandomValues(new Uint8Array(32)));

/**
 * Goes to the page of ARTA, which comes back to `PAGE`. What stays in this tab proves that
 * it was here that the login began: without it, nobody can use the address that comes back.
 */
export async function goToArta(
  { authorizeUrl, clientId }: ArtaLogin,
  connecting: string | null,
  leave = leaveTo
) {
  const state = random();
  const verifier = random();
  const challenge = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier)
  );
  sessionStorage.setItem(KEY, JSON.stringify({ state, verifier, connecting }));
  const address = new URL(authorizeUrl);
  address.search = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: window.location.origin + PAGE,
    scope: "openid profile email",
    state,
    code_challenge: written(new Uint8Array(challenge)),
    code_challenge_method: "S256",
  }).toString();
  leave(address.href);
}

const NOTHING: ArtaReturn = {
  isNew: false,
  input: null,
  gaveUp: false,
  connecting: null,
};

/** What came back, only once. It leaves the address and the browser. */
export function takeArtaReturn(): ArtaReturn {
  const found = new URLSearchParams(window.location.search);
  if (!found.size) return { ...NOTHING, isNew: true };
  window.history.replaceState(window.history.state, "", PAGE);
  try {
    const begun = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (!begun || found.get("state") !== begun.state) return NOTHING;
    sessionStorage.removeItem(KEY);
    const code = found.get("code");
    return {
      isNew: false,
      input: code && {
        code,
        verifier: begun.verifier,
        redirectUri: window.location.origin + PAGE,
      },
      gaveUp: found.get("error") === "access_denied",
      connecting: begun.connecting,
    } as ArtaReturn;
  } catch {
    return NOTHING;
  }
}
