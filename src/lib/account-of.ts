/**
 * The number of the account of a token, only to keep apart what people leave in the same
 * browser. Whether the token is good is for the server to say.
 */
export function accountOf(token: string | null | undefined): string | null {
  try {
    const content = token!.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { uid } = JSON.parse(atob(content));
    return uid === undefined ? null : String(uid);
  } catch {
    return null;
  }
}
