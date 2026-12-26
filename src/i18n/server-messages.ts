import i18n from ".";

type Key = Parameters<typeof translate>[0];
type Translation = Key | ((...found: string[]) => string);

const translate = (
  key: keyof typeof import("./locales/en/errors.json") | CountedKey,
  options: Record<string, string | number> = {}
): string => i18n.t(`errors:${key}` as "errors:offline", options);

/** The ones with a singular and a plural, which have a suffix in the file */
type CountedKey =
  | "waitMinutes"
  | "waitSeconds"
  | "scenarioLimit"
  | "algorithmLimit"
  | "runLimit"
  | "atOnce";

const counted = (key: CountedKey) => (count: string) =>
  translate(key, { count: Number(count) });

/**
 * The servers answer in English, as other programs use them too. These are the messages
 * that people can see. A new one appears in English until it is here.
 */
const MESSAGES: [RegExp, Translation][] = [
  [/^Invalid email or password/, "wrongLogin"],
  [/^This password is wrong/, "wrongPassword"],
  [/^This (ARTA )?account is already connected/, "artaTaken"],
  [/^Choose a password first, or/, "passwordFirst"],
  [/^This login took too long/, "artaTooLate"],
  [/^(The login with ARTA|This type of login) is turned off/, "artaOff"],
  [/^Your account there doesn't share an email/, "noEmailThere"],
  [/^An error occurred while logging in/, "logInFailed"],
  [/^Your session expired/, "expired"],
  [/^You logged in somewhere else/, () => i18n.t("auth.elsewhere")],
  [/^Log in to continue/, "logInFirst"],
  [/This password is too common/, "commonPassword"],
  [/^The login service is not available/, "loginDown"],
  [/^The simulation service is not available/, "simulatorDown"],
  [/^The service that turns features on/, "flagsDown"],
  [
    /^There is a problem with our notifications.* write to (.+) at (\S+)\.$/,
    (name, email) => translate("notificationsContact", { name, email }),
  ],
  [/^There is a problem with our notifications/, "notifications"],
  // How to ask for one is in a panel next to it
  [/^All the accounts of this system are taken/, "accountsFull"],
  [/^This system has no more room for accounts/, "accountsFull"],
  [/^This system doesn't accept new accounts/, "registrationClosed"],
  [/^New accounts are only for invited/, "notInvited"],
  [/^Only invited emails can log in/, "notAllowed"],
  [/^There are too many people here/, "tooManyPeople"],
  [/already registered/, "registered"],
  [/^An error occurred during registration/, "registerFailed"],
  [/^Write your name and surname/, "nameRule"],
  [/^This email address is not complete/, "emailRule"],
  [/^This email address is not right/, "emailWrong"],
  [/^This link was already used/, "usedLink"],
  [/^This link is not complete/, "incompleteLink"],
  [/^Confirm your email to run/, "confirmEmail"],
  [/^Too many emails/, "tooManyEmails"],
  [/^Too many tries\. Wait (\d+) minutes/, counted("waitMinutes")],
  [/^Too many requests\. Wait (\d+) seconds/, counted("waitSeconds")],
  [/^Too many requests at the same time/, "atTheSameTime"],
  [/^Too many tries/, "waitAWhile"],
  [/^Only admins can do this/, "onlyAdmins"],
  [/^It was not found/, "notFound"],
  [/^You have no credits left/, "noCredits"],
  [/^You can't take more credits/, "notEnoughCredits"],
  [/^You can save up to (\d+) scenarios/, counted("scenarioLimit")],
  [/^You can save up to (\d+) algorithms/, counted("algorithmLimit")],
  [/^You can keep up to (\d+) simulations/, counted("runLimit")],
  [/^You can have (\d+) simulations going/, counted("atOnce")],
  [/^The simulator reached its limit for today/, "dayLimit"],
  [/^This (run|simulation) was already started/, "alreadyStarted"],
  [/^This run already finished/, "alreadyFinished"],
  [/^Wait for this run to finish/, "waitToDelete"],
  [/^This scenario's file was not uploaded/, "notUploaded"],
  [/^Someone is in the two lists/, "twoLists"],
  [/^The simulator was restarted/, "restarted"],
  [/^The simulator had an internal problem/, "internal"],
  [/^There is a newer version of this algorithm/, "newerVersion"],
  [
    /^(.+) can't run\. Line (\d+): (.+)$/s,
    (name, line, message) => translate("cantRun", { name, line, message }),
  ],
  [
    /^Line (\d+): (.+)$/s,
    (line, message) => translate("atLine", { line, message }),
  ],
  [/^The simulation took more than .* a loop that never ends/, "endlessLoop"],
  [/^The algorithm stopped the simulation/, "algorithmStopped"],
  [/^The results are too big/, "resultsTooBig"],
  [/^The place where own algorithms run/, "sandboxBusy"],
  [/^Own algorithms can't run/, "sandboxOff"],
  [/^Only its owner can/, "onlyOwner"],
  [/^It comes with the system\. Make a copy/, "copyToChange"],
  [/^An admin has to approve it/, "needsApproval"],
  [/^There is no paper number/, "noDoi"],
  [/^This paper was not found/, "paperNotFound"],
  [/^The details of papers can't be read/, "papersDown"],
  [/^The link has to begin with/, "linkStart"],
  [/^Write the title of the paper/, "titleFirst"],
  [
    /^The \w+ can have up to (\d+) characters/,
    (count) => translate("paperTooLong", { count }),
  ],
  [/^The simulation took more than/, "tooSlow"],
  [/^The simulation stopped unexpectedly/, "stopped"],
  [
    /^The simulation stopped with an error\. (.*)$/s,
    (details) => translate("stoppedWith", { details }),
  ],
];

/** A message of a server, in the language of the app. */
export function translateServer(message: string): string {
  for (const [pattern, translation] of MESSAGES) {
    const found = message.match(pattern);
    if (!found) continue;
    return typeof translation === "string"
      ? translate(translation)
      : translation(...found.slice(1));
  }
  return message;
}
