export interface Term {
  title: string;
  text: string;
}

/** What each thing in the app is, in the words of someone who never used it. */
export const GLOSSARY = {
  scenario: {
    title: "Scenario",
    text: "The city you want to test: its places, the network between them, the servers, and the users with the services they need. You can use the same scenario in many simulations.",
  },
  simulation: {
    title: "Simulation",
    text: "One algorithm working on one scenario, second by second. At the end you can watch every decision it made. Each simulation uses one credit.",
  },
  algorithm: {
    title: "Algorithm",
    text: "The strategy that decides on which server each service runs, and when to move it. Simulating the same scenario with two algorithms shows which one serves its users better.",
  },
  smms: {
    title: "SMMS",
    text: "Many small agents, one for each service. Each agent looks by itself for the closest server with room for its service.",
  },
  thea: {
    title: "Thea",
    text: "One central algorithm that decides for all the services. It weighs the delay for users, privacy and the power the servers use.",
  },
  place: {
    title: "Place",
    text: "A point of the city, with an antenna that users nearby connect to. Lines between places are network links, and each one adds some delay.",
  },
  server: {
    title: "Server",
    text: "A computer in a place of the city that runs services. The closer it is to a user, the faster it answers. On the map it is a numbered square, and it fills up as its CPU gets busy.",
  },
  cloud: {
    title: "Cloud",
    text: "A data centre with room for everything, but far away, so its answers take longer.",
  },
  user: {
    title: "User",
    text: "Someone in the city who uses an application. Each dot on the map is a user. Some stay in the same place, and others walk around.",
  },
  service: {
    title: "Service",
    text: "The program a user needs. It has to run on a server with enough free CPU and memory. Choosing that server is the job of the algorithm.",
  },
  request: {
    title: "Requests",
    text: "In every step, each user who is using an application counts as one request. It can be answered on time, answered late, or left waiting.",
  },
  onTime: {
    title: "On time",
    text: "The answer arrived within the delay the user accepts.",
  },
  late: {
    title: "Late",
    text: "The user got an answer, but it took longer than they accept. Usually the service runs too far from them.",
  },
  waiting: {
    title: "Waiting",
    text: "The user got no answer, because the service isn't running on any server yet.",
  },
  outcomes: {
    title: "On time, late and waiting",
    text: "On time: the answer came within the delay the user accepts. Late: it took longer than that. Waiting: the service isn't running anywhere yet, so there was no answer.",
  },
  delay: {
    title: "Delay",
    text: "How long an answer takes to reach the user, in milliseconds. It grows with the network links between the user and the server.",
  },
  acceptedDelay: {
    title: "Delay a user accepts",
    text: "The longest delay that is still fine for the user. Anything above it counts as late.",
  },
  placed: {
    title: "Services placed",
    text: "How many services were running on a server at the end. The others never found one with room.",
  },
  moves: {
    title: "Moves",
    text: "How many times a service changed from one server to another. Moving can bring it closer to its user, but it also takes time and network.",
  },
  power: {
    title: "Average power",
    text: "The electricity all the servers used together, on average, in watts.",
  },
  cpuUse: {
    title: "CPU in use at the edge",
    text: "How busy the servers in the city were, all together. The cloud isn't counted.",
  },
  memory: {
    title: "Memory",
    text: "What a server has available for its services. A service only fits where there is enough free memory.",
  },
  step: {
    title: "Step",
    text: "One simulated second. In each step users move and make requests, and the algorithm may place or move services.",
  },
  steps: {
    title: "Steps",
    text: "How long to simulate. One step is one second in the city. 60 is enough to see most services find a server; use more to see what happens as users walk.",
  },
  seed: {
    title: "Seed",
    text: "The number that all the random choices come from. With the same seed you always get the same result. Change it to see if the result was luck.",
  },
  stopWhenPlaced: {
    title: "Stop when all are placed",
    text: "Ends the simulation as soon as every service has a server. Leave it off to also see what happens afterwards, for example when users walk away.",
  },
  changes: {
    title: "Changes",
    text: "Steps where something happened: a service was placed or moved, or more users became late. They are the small marks under the timeline.",
  },
  timeline: {
    title: "Where each service ran",
    text: "Each line is a service, and time goes from left to right. The number inside is the server it was on, and C is the cloud. The colour says if its users were on time, late or waiting. A dark line below means it was moving. Tap anywhere to go to that moment.",
  },
  notes: {
    title: "Algorithm's notes",
    text: "What the algorithm wrote while it decided, in this step. In SMMS, each agent takes care of one service.",
  },
  metrics: {
    title: "Raw data",
    text: "A JSON file with everything EdgeSimPy measured in each step, to analyse with your own tools.",
  },
  walking: {
    title: "Users who walk",
    text: "They go from place to place during the simulation. A server that was close can become far, and the algorithm may have to move their service.",
  },
  pause: {
    title: "Rest in each place",
    text: "How many steps a walking user stays in a place before going to the next one.",
  },
  serviceSize: {
    title: "Size of the services",
    text: "How much CPU and memory they need. Heavy ones fill the servers sooner, so some may not fit.",
  },
  mapHelp: {
    title: "How to read the map",
    text: "Circles are places and lines are the network. Numbered squares are servers, which fill up as they get busy. Dots are users: blue is on time, orange is late and empty is waiting. A dashed frame is a server preparing a service, and an arrow is a service moving. Tap a server or a user to follow it.",
  },
  problems: {
    title: "Problems",
    text: "Things in the scenario that would break the simulation or give strange results. Errors must be fixed before saving. The others are only warnings.",
  },
  credits: {
    title: "Credits",
    text: "Each simulation uses one credit. It comes back if the simulation can't start. Deleting a simulation doesn't give its credit back.",
  },
  savedScenarios: {
    title: "Saved scenarios",
    text: "How many scenarios your account can keep. Delete one to make room for another.",
  },
  savedSimulations: {
    title: "Saved simulations",
    text: "How many simulations your account can keep. Delete one to make room for another.",
  },
  atOnce: {
    title: "At the same time",
    text: "How many simulations can be going at once. When one ends, you can start another.",
  },
  systemAccounts: {
    title: "Accounts",
    text: "How many people can have an account. When it is full, new people see how to ask you for one. Lowering it removes nobody.",
  },
  systemSimulations: {
    title: "Simulations of everyone in 24 hours",
    text: "Protects the servers from too much work in one day, whatever credits people have. Admins aren't counted.",
  },
  startingCredits: {
    title: "First credits",
    text: "What each new account begins with. Changing it doesn't change the accounts that already exist.",
  },
  invite: {
    title: "Invite",
    text: "Guarantees an account to someone, even when there is no more room. They still have to create it, with this email.",
  },
} satisfies Record<string, Term>;

export type TermName = keyof typeof GLOSSARY;

/** The order of the guide */
export const GUIDE: { title: string; terms: TermName[] }[] = [
  {
    title: "The city",
    terms: ["scenario", "place", "server", "cloud", "user", "service"],
  },
  {
    title: "The simulation",
    terms: ["simulation", "algorithm", "smms", "thea", "steps", "seed"],
  },
  {
    title: "The results",
    terms: [
      "request",
      "onTime",
      "late",
      "waiting",
      "delay",
      "placed",
      "moves",
      "power",
      "cpuUse",
      "timeline",
      "notes",
      "metrics",
    ],
  },
  {
    title: "Your account",
    terms: ["credits", "savedScenarios", "savedSimulations", "atOnce"],
  },
];

/** Fields of an EdgeSimPy file, by their name in it */
export const FIELDS: Record<string, string> = {
  coordinates: "Where it is in the city: column and row.",
  coordinates_trace:
    "Where the user is in each step, from the first to the last.",
  cpu: "How many CPU cores the server has.",
  memory: "How much memory the server has, in MB.",
  disk: "How much disk the server has, in MB.",
  cpu_demand:
    "In a service, the CPU cores it needs. In a server, the ones already taken.",
  memory_demand:
    "In a service, the memory it needs, in MB. In a server, what is already taken.",
  disk_demand: "Disk already taken, in MB.",
  delay: "Milliseconds this link adds to everything that crosses it.",
  bandwidth: "How much data the link can carry at once.",
  bandwidth_demand: "How much of the bandwidth is already taken.",
  wireless_delay: "Milliseconds between a user and the antenna.",
  delay_slas:
    "The longest delay the user accepts for each application, in milliseconds.",
  delays: "The delay of each application at the start.",
  communication_paths: "The way through the network to each application.",
  making_requests: "When the user starts using each application.",
  providers_trust: "How much the user trusts the company behind each server.",
  privacy_requirement:
    "How private the service is. Thea keeps private ones on servers the user trusts.",
  infrastructure_provider: "The company the server belongs to.",
  active: "Whether it is turned on.",
  available: "Whether it accepts new services.",
  power_model: "The formula that says how much electricity it uses.",
  power_model_parameters: "The values of the formula for its electricity.",
  max_concurrent_layer_downloads:
    "How many parts of container images it can download at once.",
  image_digest: "The container image the service starts from.",
  duration_values: "For how many steps the user keeps using the application.",
  interval_values: "How many steps the user waits before using it again.",
  size: "Its size, in MB.",
  base_station: "The antenna of the place where it is.",
  network_switch:
    "The network equipment that connects the place to the others.",
  mobility_model: "How the user walks around.",
  access_patterns: "When the user makes requests.",
};
