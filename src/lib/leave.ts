/** Goes to another site. Apart, so that the tests can stay in the page. */
export const leaveTo = (address: string) => window.location.assign(address);
/** The page of now isn't there when the person comes back */
export const leaveForGood = (address: string) =>
  window.location.replace(address);
