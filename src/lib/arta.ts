/** The web version has its own file. The phones don't have this login yet. */
export interface ArtaLogin {
  authorizeUrl: string;
  clientId: string;
}
export interface ArtaReturn {
  /** To ask the login with. Null when the person gave up or the address isn't complete */
  input: { code: string; verifier: string; redirectUri: string } | null;
  gaveUp: boolean;
  /** The account that asked to be connected, or null when it was to log in */
  connecting: string | null;
}

export const HAS_ARTA = false;
export const goToArta = async (
  _login: ArtaLogin,
  _connecting: string | null
): Promise<void> => undefined;
export const takeArtaReturn = (): ArtaReturn => ({
  input: null,
  gaveUp: false,
  connecting: null,
});
