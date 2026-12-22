import type { DenyReason } from "./game-auth";

export type GateLocale = "de" | "en";

export type GateMessage = {
  readonly title: string;
  readonly hint: string;
  /** Offering "check again" only makes sense when a network problem caused the lock. */
  readonly canRetry: boolean;
};

const DE: Record<DenyReason | "pending", GateMessage> = {
  pending: {
    title: "Konto wird geprüft …",
    hint: "Einen Moment bitte.",
    canRetry: false,
  },
  not_launched: {
    title: "Nur über den Grimoire Launcher",
    hint: "Archiv des Vergessens startest du im Grimoire Launcher, nachdem du dich mit deinem Grimoire-Konto angemeldet hast.",
    canRetry: false,
  },
  invalid_token: {
    title: "Anmeldung beendet",
    hint: "Deine Anmeldung im Launcher ist abgelaufen oder wurde beendet. Melde dich im Grimoire Launcher neu an und starte das Spiel von dort.",
    canRetry: false,
  },
  token_expired: {
    title: "Start abgelaufen",
    hint: "Starte das Spiel noch einmal über den Grimoire Launcher.",
    canRetry: false,
  },
  offline: {
    title: "Keine Verbindung",
    hint: "Dein Konto konnte nicht geprüft werden. Verbinde dich mit dem Internet und versuche es erneut.",
    canRetry: true,
  },
  grace_expired: {
    title: "Offline-Zeit abgelaufen",
    hint: "Das Spiel konnte zu lange nicht prüfen, ob du angemeldet bist. Sobald die Verbindung steht, geht es weiter.",
    canRetry: true,
  },
  product_mismatch: {
    title: "Prüfung fehlgeschlagen",
    hint: "Starte das Spiel über den Grimoire Launcher neu. Hilft das nicht, aktualisiere den Launcher.",
    canRetry: false,
  },
  bad_response: {
    title: "Prüfung fehlgeschlagen",
    hint: "Starte das Spiel über den Grimoire Launcher neu. Hilft das nicht, aktualisiere den Launcher.",
    canRetry: false,
  },
};

const EN: Record<DenyReason | "pending", GateMessage> = {
  pending: {
    title: "Checking your account …",
    hint: "One moment, please.",
    canRetry: false,
  },
  not_launched: {
    title: "Only through the Grimoire Launcher",
    hint: "You start Archiv des Vergessens in the Grimoire Launcher after signing in with your Grimoire account.",
    canRetry: false,
  },
  invalid_token: {
    title: "Signed out",
    hint: "Your sign-in in the launcher has expired or was ended. Sign in again in the Grimoire Launcher and start the game from there.",
    canRetry: false,
  },
  token_expired: {
    title: "Start expired",
    hint: "Start the game again through the Grimoire Launcher.",
    canRetry: false,
  },
  offline: {
    title: "No connection",
    hint: "Your account could not be checked. Connect to the internet and try again.",
    canRetry: true,
  },
  grace_expired: {
    title: "Offline time is up",
    hint: "The game could not check your sign-in for too long. Play continues as soon as the connection is back.",
    canRetry: true,
  },
  product_mismatch: {
    title: "Check failed",
    hint: "Restart the game through the Grimoire Launcher. If that does not help, update the launcher.",
    canRetry: false,
  },
  bad_response: {
    title: "Check failed",
    hint: "Restart the game through the Grimoire Launcher. If that does not help, update the launcher.",
    canRetry: false,
  },
};

export function gateLocale(language: string | undefined): GateLocale {
  return language?.toLowerCase().startsWith("de") === true ? "de" : "en";
}

export function gateMessage(
  reason: DenyReason | "pending",
  locale: GateLocale,
): GateMessage {
  return (locale === "de" ? DE : EN)[reason];
}

export const GATE_LABELS = {
  de: { retry: "Erneut prüfen", quit: "Beenden", offline: "Offline — Konto wird später geprüft" },
  en: { retry: "Check again", quit: "Quit", offline: "Offline — account will be checked later" },
} as const;
