/** Phones: only until the app closes. The web has its own file. */
let place: string | null = null;

export const returnStorage = {
  read: () => place,
  save: (text: string) => void (place = text),
  clear: () => void (place = null),
};
