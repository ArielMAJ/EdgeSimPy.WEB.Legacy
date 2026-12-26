# Architecture

From the outside to the inside, in the levels of the [C4 model](https://c4model.com). A change that makes one of these
diagrams wrong also changes the diagram, in the same pull request.

This is one part of EdgeSimPy.WEB. The whole system is in [EdgeSimPy.WEB.Sys](https://github.com/ArielMAJ/EdgeSimPy.WEB.Sys/blob/main/docs/architecture.md).

## 1. Context

```mermaid
flowchart LR
    person(["Person"]) -->|"browser, Android or iOS"| app["App<br/><i>this repository</i>"]
    app -->|"GraphQL, with the login"| bff["BFF"]
    app -->|"scenarios and results, with links that expire"| storage[("Storage")]
```

The app only knows the BFF. The other services are behind it.

## 2. Components

```mermaid
flowchart LR
    public["Pages before the login<br/><i>src/app</i>"] --> session["lib/session<br/><i>who is logged in</i>"]
    inside["Pages after the login<br/><i>src/app/(app)</i>"] --> data["lib/data<br/><i>TanStack Query</i>"]
    inside --> editor["components/editor<br/><i>map, forms and JSON of a city</i>"]
    inside --> code["components/code<br/><i>editor of algorithms</i>"]
    inside --> viewer["components/viewer<br/><i>replays each step</i>"]
    session --> api["lib/api"]
    data --> api
    editor --> scenario["lib/scenario<br/><i>builds and checks a city</i>"]
    editor --> drafts["lib/drafts<br/><i>nothing written is lost</i>"]
    code --> drafts
    code --> ruff["lib/algorithms/ruff<br/><i>checks Python in the browser</i>"]
    viewer --> files["lib/files, trace<br/><i>downloads and reads files</i>"]
    api --> bff["BFF"]
    files --> storage[("Storage")]
```

- **`components/ui`, `motion` and `TwoWaySwitch`** are used by all the pages, so that everything looks and moves alike.
- **`i18n`** has English, Portuguese and Spanish, also for the errors of the server.
- Files that end in `.web` are the version for browsers of what phones do in another way, such as the code editor.

### Logging in with ARTA, Google or Apple

```mermaid
sequenceDiagram
    participant Person
    participant App
    participant ARTA as Page of ARTA, Google or Apple
    participant BFF
    Person->>App: Continue with one of them
    App->>App: keeps two secrets of this login in the tab
    App->>ARTA: goes there, with what checks them
    ARTA->>App: /login/arta, with a code that works once
    App->>App: did it begin in this tab?
    App->>BFF: the code and its secret
    alt connected, or new
        BFF->>App: the login
    else the email already has an account here
        BFF->>App: a ticket
        Person->>App: the password of the account here
        App->>BFF: ticket and password
        BFF->>App: the login, with both connected
    end
```

`/login/arta` opened without a code begins the login, which is how the list of apps of ARTA opens this one.

The app never talks to Google or Apple. It sends the person to the site of ARTA, which goes on to them and comes back to this same page,
so only ARTA.SSO has their keys.

Each button is only there when the panel of ARTA.SSO turns it on. The phones don't have them yet.

## 3. How a result is opened

```mermaid
sequenceDiagram
    actor P as Person
    participant App
    participant BFF
    participant Storage
    P->>App: opens a run
    App->>BFF: how is it?
    BFF-->>App: finished, its summary, and links to its files
    App->>Storage: downloads the recording
    Storage-->>App: every step of the simulation
    App-->>P: replays it on the map, without asking for more
```

## 4. What stays in the device

| What | Where |
| --- | --- |
| Login | Browser storage, or the secure storage of the phone |
| Language, light or dark | Storage of the device. The BFF knows the language in each request, for the emails |
| Drafts | Storage of the device, for each account, until they are saved or discarded |

## 5. From a change to production

```mermaid
flowchart LR
    branch["Branch"] -->|"pull request, tests"| dev
    dev -->|"release pull request, tests with the whole system"| main
    main --> vercel["Vercel"]
    main --> tag["Tag and GitHub release"]
```
