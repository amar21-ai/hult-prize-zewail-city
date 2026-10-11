// Every user-facing string lives here so Arabic can be added without touching components.
export const en = {
  site: {
    name: "Hult Prize at Zewail City",
    shortName: "Hult Prize ZC",
    description:
      "The Hult Prize campus program at Zewail City of Science and Technology: sessions, teams, startups and the campus competition.",
    skipToContent: "Skip to content",
  },
  nav: {
    home: "Home",
    about: "About the Hult Prize",
    academy: "Academy",
    events: "Events",
    startups: "Startups",
    competition: "Competition",
    team: "Team",
    people: "Mentors & speakers",
    sponsors: "Sponsors",
    news: "News",
    faq: "FAQ & contact",
    archive: "Seasons",
    menu: "Menu",
    close: "Close",
  },
  season: {
    label: "Season",
    current: "Current season",
    switcher: "Switch season",
  },
  home: {
    comingTitle: "The season is warming up",
    comingBody: "Events, photos and numbers appear here as the season happens.",
  },
  auth: {
    loginTitle: "Admin login",
    loginIntro: "Sign in to manage the Hult Prize at Zewail City site.",
    email: "Email",
    password: "Password",
    signIn: "Sign in",
    signingIn: "Signing in…",
    signOut: "Sign out",
    forgot: "Email me a sign-in link instead",
    linkSent: "Check your inbox for a sign-in link.",
    invalid: "That email and password don't match. Try again or use a sign-in link.",
    linkExpired: "That sign-in link has expired or was already used. Sign in with your password or request a new link.",
    noAccess:
      "Your account exists but has no admin or editor access yet. Ask a current admin to give you a role.",
  },
  admin: {
    title: "Admin",
    dashboard: "Dashboard",
    welcome: "Hi",
    viewSite: "View site",
    roleAdmin: "Admin",
    roleEditor: "Editor",
  },
  footer: {
    rights: "Hult Prize at Zewail City",
    admin: "Admin",
  },
} as const;

export type Dictionary = typeof en;
