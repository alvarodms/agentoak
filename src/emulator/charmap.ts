/**
 * Decodes game-encoded text (as it sits in RAM or ROM) into readable strings,
 * using the hack's own pokeemerald/charmap.txt, so the harness can report
 * what a dialogue box says without OCR.
 */

import fs from "node:fs";

const EOS = 0xff;
const CHAR_NEWLINE = 0xfe;
const PLACEHOLDER_BEGIN = 0xfd;
const EXT_CTRL_CODE_BEGIN = 0xfc;
const CHAR_PROMPT_CLEAR = 0xfb;
const CHAR_PROMPT_SCROLL = 0xfa;
const CHAR_EXTRA_SYMBOL = 0xf9;
const CHAR_KEYPAD_ICON = 0xf8;
const CHAR_DYNAMIC = 0xf7;

/**
 * Bytes taken by an FC control code, counting the code byte but not the FC.
 * Mirrors GetExtCtrlCodeLength() in pokeemerald/src/string_util.c; codes
 * outside the table take 1.
 */
const EXT_CTRL_CODE_LENGTHS = [1, 2, 2, 2, 4, 2, 2, 1, 2, 1, 1, 3, 2, 2, 2, 1, 3, 2, 2, 2, 2, 1, 1, 1, 1];

/** Readable forms for the named single-byte glyphs in the Latin block. */
const GLYPH_NAMES: Record<string, string> = {
  LV: "Lv",
  PK: "PK",
  UP_ARROW: "↑",
  DOWN_ARROW: "↓",
  LEFT_ARROW: "←",
  RIGHT_ARROW: "→",
};

export interface Charmap {
  /** Byte → glyph for single-byte characters (Latin block only). */
  glyphs: Map<number, string>;
  /** FD argument → placeholder name, e.g. 0x01 → "PLAYER". */
  placeholders: Map<number, string>;
}

const ENTRY = /^('(?:\\'|[^'])+'|[A-Z_0-9]+)\s*=\s*((?:[0-9A-Fa-f]{2}\s*)+)(?:@.*)?$/;

/** Parses charmap.txt. The Japanese blocks reuse byte values and are skipped. */
export function parseCharmap(text: string): Charmap {
  const glyphs = new Map<number, string>();
  const placeholders = new Map<number, string>();
  let inJapanese = false;

  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (line.startsWith("@")) {
      if (/^@ (Hiragana|Katakana|Japanese)/.test(line)) inJapanese = true;
      else inJapanese = false;
      continue;
    }
    const m = ENTRY.exec(line);
    if (!m) continue;
    const bytes = m[2].trim().split(/\s+/).map((b) => parseInt(b, 16));
    const key = m[1];

    if (key.startsWith("'")) {
      if (inJapanese || bytes.length !== 1) continue;
      const glyph = key.slice(1, -1).replace(/^\\'$/, "'");
      if (!glyphs.has(bytes[0])) glyphs.set(bytes[0], glyph);
      continue;
    }
    if (bytes.length === 1 && GLYPH_NAMES[key] && !glyphs.has(bytes[0])) {
      glyphs.set(bytes[0], GLYPH_NAMES[key]);
    } else if (bytes.length === 2 && bytes[0] === PLACEHOLDER_BEGIN && !placeholders.has(bytes[1])) {
      // Field placeholders come before the battle (B_*) ones in the file,
      // so first-wins keeps PLAYER rather than B_BUFF2 for FD 01.
      placeholders.set(bytes[1], key);
    } else if (key === "PKMN" && bytes.length === 2 && !glyphs.has(bytes[1])) {
      glyphs.set(bytes[1], "MN");
    }
  }
  return { glyphs, placeholders };
}

export function loadCharmap(path: string): Charmap {
  return parseCharmap(fs.readFileSync(path, "utf8"));
}

/**
 * Encodes plain text (no placeholders or control codes) into game bytes,
 * terminated with EOS. Throws on characters the charmap cannot represent.
 */
export function encodeGameText(text: string, charmap: Charmap): Uint8Array {
  const reverse = new Map<string, number>();
  for (const [byte, glyph] of charmap.glyphs) {
    if ([...glyph].length === 1 && !reverse.has(glyph)) reverse.set(glyph, byte);
  }
  const out: number[] = [];
  for (const ch of text) {
    if (ch === "\n") {
      out.push(CHAR_NEWLINE);
      continue;
    }
    const byte = reverse.get(ch);
    if (byte === undefined || byte === EOS) throw new Error(`character ${JSON.stringify(ch)} is not in the charmap`);
    out.push(byte);
  }
  out.push(EOS);
  return Uint8Array.from(out);
}

/** Argument bytes that follow the byte at `i` when it is a control code or placeholder; 0 for plain text. */
function argumentBytes(bytes: Uint8Array, i: number): number {
  switch (bytes[i]) {
    case EXT_CTRL_CODE_BEGIN:
      return EXT_CTRL_CODE_LENGTHS[bytes[i + 1]] ?? 1;
    case PLACEHOLDER_BEGIN:
    case CHAR_KEYPAD_ICON:
    case CHAR_EXTRA_SYMBOL:
    case CHAR_DYNAMIC:
      return 1;
    default:
      return 0;
  }
}

/** Lines the message box shows at once. */
const BOX_LINES = 2;

/** A line drawn below the message box, where nobody sees it. */
export interface OffBoxLine {
  /** 1 for the text before the first \p. */
  page: number;
  /** The line's raw bytes, for decodeGameText. */
  bytes: Uint8Array;
}

/**
 * Lines of a text that a two-line message box draws out of sight (C456). \n moves the cursor down a row,
 * \l scrolls (the cursor stays on its row) and \p starts a new page at row 1, so only the first break
 * of a page may be \n. Same rule as lostLines in pokeemerald/scripts/check_text_width.cjs.
 */
export function offBoxPages(bytes: Uint8Array): OffBoxLine[] {
  const lost: OffBoxLine[] = [];
  let page = 1;
  let row = 1;
  let start = 0;
  const endLine = (end: number) => {
    if (row > BOX_LINES && end > start) lost.push({ page, bytes: bytes.slice(start, end) });
    start = end + 1;
  };
  let i = 0;
  for (; i < bytes.length && bytes[i] !== EOS; i += 1 + argumentBytes(bytes, i)) {
    const b = bytes[i];
    if (b !== CHAR_NEWLINE && b !== CHAR_PROMPT_SCROLL && b !== CHAR_PROMPT_CLEAR) continue;
    endLine(i);
    if (b === CHAR_NEWLINE) row++;
    else if (b === CHAR_PROMPT_CLEAR) {
      page++;
      row = 1;
    }
  }
  endLine(Math.min(i, bytes.length));
  return lost;
}

/**
 * Decodes bytes up to EOS (0xFF) or the end of the buffer.
 *
 * Line breaks (\n, \l) become "\n" and paragraph breaks (\p) become "\n\n".
 * Placeholders stay symbolic ("{PLAYER}"), formatting codes (colours, fonts,
 * pauses, sounds) are dropped, and unknown bytes show as "{0xNN}".
 */
export function decodeGameText(bytes: Uint8Array, charmap: Charmap): string {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    switch (b) {
      case EOS:
        return out;
      case CHAR_NEWLINE:
      case CHAR_PROMPT_SCROLL:
        out += "\n";
        break;
      case CHAR_PROMPT_CLEAR:
        out += "\n\n";
        break;
      case PLACEHOLDER_BEGIN: {
        const id = bytes[++i];
        out += `{${charmap.placeholders.get(id) ?? `PLACEHOLDER_${id}`}}`;
        break;
      }
      case EXT_CTRL_CODE_BEGIN:
      case CHAR_KEYPAD_ICON:
      case CHAR_EXTRA_SYMBOL:
      case CHAR_DYNAMIC:
        i += argumentBytes(bytes, i); // formatting and icons carry no text
        break;
      default:
        out += charmap.glyphs.get(b) ?? `{0x${b.toString(16).padStart(2, "0")}}`;
    }
  }
  return out;
}
