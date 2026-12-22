/**
 * Patchnotes pro Version (für Spieler, kurz und lesbar) und die Merkung,
 * welche Version zuletzt bestätigt wurde. Die Merkung liegt bewusst NICHT im
 * Spielstand (kein Schema-Bump), sondern in localStorage.
 */
export type PatchNotesEntry = {
  readonly version: string;
  readonly de: { readonly title: string; readonly items: readonly string[] };
  readonly en: { readonly title: string; readonly items: readonly string[] };
};

/** Neueste zuerst. Zu jeder Release-Version einen Eintrag ergänzen. */
export const PATCH_NOTES: readonly PatchNotesEntry[] = [
  {
    version: "0.5.0-alpha",
    de: {
      title: "Grimoire-Konto",
      items: [
        "Das Spiel startet jetzt über den Grimoire Launcher und braucht ein angemeldetes Grimoire-Konto.",
        "Jedes Konto hat seinen eigenen Spielstand. Dein bisheriger Spielstand wird vom ersten Konto übernommen, mit dem du dich anmeldest.",
      ],
    },
    en: {
      title: "Grimoire account",
      items: [
        "The game now starts through the Grimoire Launcher and requires a signed-in Grimoire account.",
        "Every account has its own save. Your existing save is adopted by the first account you sign in with.",
      ],
    },
  },
  {
    version: "0.4.4-alpha",
    de: {
      title: "Sicherheits- und Stabilitätsupdate",
      items: [
        "Der Launcher und das Spiel verwenden aktualisierte Sicherheitsbausteine (Verschlüsselung, Update-Prüfung, ZIP-Entpacken). Das Spiel verhält sich unverändert.",
        "Die Signaturprüfung beim Herunterladen von Updates ist auf die neueste Bibliothek umgestellt.",
        "Neu: Diese Patchnotes erscheinen einmal nach jedem Update, bevor du deinen Charakter wählst.",
        "Deine Spielstände bleiben unverändert und laden wie gewohnt.",
      ],
    },
    en: {
      title: "Security and stability update",
      items: [
        "The launcher and the game use updated security components (encryption, update checks, ZIP extraction). Gameplay is unchanged.",
        "Signature verification of downloaded updates now uses the latest library.",
        "New: these patch notes appear once after every update, before you pick your character.",
        "Your saves are untouched and load as usual.",
      ],
    },
  },
];

export const PATCH_NOTES_SEEN_KEY = "adv.patchnotes.seenVersion";

type KeyValueStore = Pick<Storage, "getItem" | "setItem">;

function defaultStore(): KeyValueStore | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** Eintrag der aktuellen Version, falls vorhanden und noch nicht bestätigt. */
export function pendingPatchNotes(
  currentVersion: string,
  store: KeyValueStore | null = defaultStore(),
): PatchNotesEntry | null {
  const entry = PATCH_NOTES.find((e) => e.version === currentVersion);
  if (entry === undefined) {
    return null;
  }
  try {
    if (store?.getItem(PATCH_NOTES_SEEN_KEY) === currentVersion) {
      return null;
    }
  } catch {
    return null;
  }
  return entry;
}

export function markPatchNotesSeen(
  version: string,
  store: KeyValueStore | null = defaultStore(),
): void {
  try {
    store?.setItem(PATCH_NOTES_SEEN_KEY, version);
  } catch {
    // Speicher gesperrt: Hinweis erscheint beim nächsten Start erneut — harmlos.
  }
}
