let taken: string | null = null;

/**
 * The token of a link from an email, which comes after the "#". It leaves the address,
 * so it isn't in the history of the browser or in a screenshot.
 */
export function takeLinkToken(): string | null {
  const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
  if (token) {
    taken = token;
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname + window.location.search
    );
  }
  return taken;
}
