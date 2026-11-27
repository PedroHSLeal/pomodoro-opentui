/** Ids name data folders, so they must be safe as a folder name. */
export const ID_PATTERN = /^[\w-]+(\.[\w-]+)*$/;

const ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

/** A random id like `w_k3f9a`, not in `taken`. */
export function randomId(prefix: "w" | "t", taken: Set<string>): string {
  for (;;) {
    let id = `${prefix}_`;
    for (let i = 0; i < 5; i++) {
      id += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    }
    if (!taken.has(id)) {
      taken.add(id);
      return id;
    }
  }
}
