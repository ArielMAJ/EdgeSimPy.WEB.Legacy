# EdgeSimPy.WEB

The app of EdgeSimPy.Web, an independent interface for the [EdgeSimPy](https://github.com/EdgeSimPy/EdgeSimPy) simulator, for browsers, Android and iOS. Written in React Native with Expo.

- **Scenarios**: describe a city in a few questions or bring an EdgeSimPy dataset. Then change it on a map, in forms or as JSON.
- **Simulations**: apply one or more placement algorithms to a scenario, follow their progress and keep the results in your account. Each one uses a credit.
- **Step by step**: replay a simulation on the map. Tap a server, user or service to follow it, and read what the algorithm wrote while deciding.
- **Compare**: put finished simulations side by side.
- **Guide and tips**: question marks next to every term. Their texts are all in `src/lib/glossary.ts`.
- **Admin**: find people, give credits and change the limits of the system.

It only talks to [EdgeSimPy.WEB.BFF](https://github.com/ArielMAJ/EdgeSimPy.WEB.BFF). Scenario files and results go straight to and from the storage, through links that expire.

How the parts fit together: [docs/architecture.md](docs/architecture.md).

## Run it

To run the whole system with one command, use [EdgeSimPy.WEB.Sys](https://github.com/ArielMAJ/EdgeSimPy.WEB.Sys). For the app alone, with a BFF already running:

```sh
cp .env.example .env
npm install
npm run web       # browser
npm start         # shows a QR code to open it on a phone with Expo Go
```

On a phone, `EXPO_PUBLIC_BFF_URL` needs the IP of your computer instead of `localhost`.

## Check it

```sh
npm test
npm run typecheck
```

## Where things are

| Folder | What it has |
| --- | --- |
| `src/app` | Screens. The path of the file is the path in the app |
| `src/components/editor` | Scenario editor |
| `src/components/viewer` | Step by step viewer |
| `src/lib/scenario` | Creates, changes and checks scenarios. No interface here |
| `src/lib/trace.ts` | Reads the recording of a run |
| `src/lib/api.ts`, `data.ts` | GraphQL requests and their cache |
| `tests` | Opens the whole app and uses it by what is on the screen. `tests/helpers/app.tsx` answers in the place of the BFF |

## Languages

The texts are in `src/i18n/locales`, one folder for each language, and [i18next](https://www.i18next.com) shows them. The app begins in the first language of the device that it has, then in the one of the region or time zone, and then in English. People can choose another one.

- **A new text** goes in the files of every language, and is used with `t("section.name")`. The compiler refuses a key that doesn't exist, and `npm test` says what is missing in each language.
- **A new language** is a copy of the folder of another one, translated, and a line in `src/i18n/index.ts`.
- **Messages of the servers** come in English. `src/i18n/server-messages.ts` recognizes them.
