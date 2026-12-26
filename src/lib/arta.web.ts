import type { ArtaLogin, ArtaReturn } from "./arta";
import { leaveTo } from "./leave";
import { PROVIDERS, type Provider } from "./providers";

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
 * Goes to ARTA, to Google or to Apple, and all of them come back to `PAGE`. What stays in this tab proves that
 * it was here that the login began: without it, nobody can use the address that comes back.
 */
export async function goToArta(
  provider: Provider,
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
  sessionStorage.setItem(
    KEY,
    JSON.stringify({ provider, state, verifier, connecting })
  );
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
  provider: "arta",
  isNew: false,
  input: null,
  gaveUp: false,
  failed: false,
  connecting: null,
};

let taken: { state: string | null; answer: ArtaReturn } | null = null;

/**
 * What came back. It works once, and leaves the address and the browser. The page can be
 * made more than once while it opens, and gets the same answer each time.
 */
export function takeArtaReturn(): ArtaReturn {
  const { search } = window.location;
  const found = new URLSearchParams(search);
  const state = found.get("state");
  if (taken && (!search || state === taken.state)) return taken.answer;
  if (!search) return { ...NOTHING, isNew: true };
  window.history.replaceState(window.history.state, "", PAGE);
  taken = { state, answer: read(found) };
  return taken.answer;
}

/** ARTA always comes back to a new page, which remembers nothing. For the tests */
export const forgetArtaReturn = () => void (taken = null);

function read(found: URLSearchParams): ArtaReturn {
  try {
    const begun = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (!begun || found.get("state") !== begun.state) return NOTHING;
    sessionStorage.removeItem(KEY);
    const code = found.get("code");
    return {
      provider: PROVIDERS.includes(begun.provider) ? begun.provider : "arta",
      isNew: false,
      input: code && {
        code,
        verifier: begun.verifier,
        redirectUri: window.location.origin + PAGE,
      },
      gaveUp: found.get("error") === "access_denied",
      failed: !code && found.get("error") !== "access_denied",
      connecting: begun.connecting,
    } as ArtaReturn;
  } catch {
    return NOTHING;
  }
}
