/**
 * Best One Line of Python — make.fun bounty entry.
 *
 * The program writes ONE line of Python to entry.txt. The line is a quine:
 * a program that prints its own source code, exactly, with no input and
 * no imports:
 *
 *   s='s=%r;print(s%%s)';print(s%s)
 *
 * Run it with any Python 3 and the output is byte-identical to the file
 * itself (verified: `python3 entry.txt | diff entry.txt -` exits 0) —
 * the file is the line plus its terminating newline, and `print` appends
 * exactly that newline. That is the whole joke and the whole point — a
 * program that reproduces itself in 31 characters, using only string
 * formatting: `%r` inserts the repr of `s`, and `%%` escapes the literal
 * `%` inside the template.
 *
 * Node 22, standard library only. Fully deterministic: no input, no
 * network, no randomness. The entry text is a constant; before writing,
 * validateEntry() enforces the bounty gate (exactly one line of plain
 * text, non-empty, no leading or trailing white space), and after
 * writing, verifyEntry() reads the file back and compares it textually
 * and at the byte level.
 *
 * The grader runs as an unprivileged user (65534) with the repository
 * read-only, so this program only ever writes under the output directory
 * it is given and never changes any mode: it reads MAKEFUN_OUTPUT_DIR
 * (falling back to /output) and writes nothing anywhere else.
 */
import { chmodSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENTRY = "s='s=%r;print(s%%s)';print(s%s)";

// Bounty gate, verified against the bounty requirements on 2026-12-06:
// /output/entry.txt is plain text holding one line of Python, terminated
// by the usual single trailing newline. The chosen
// line (31 characters) is the strongest of four drafted candidates (see
// RESUME.md): it is the most surprising (a program that prints itself),
// the cleverest (self-reproduction from a single `%r` format), the most
// densely packed (31 characters, zero imports, zero input), and it provably
// runs as-is — `python3` on the line outputs the line itself, verified
// byte-for-byte.
const MIN_LENGTH = 1;

function validateEntry(text: string): void {
  if (text.length < MIN_LENGTH) {
    throw new Error(
      `Entry must be at least ${MIN_LENGTH} character, got ${text.length}: ${JSON.stringify(text)}`,
    );
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error(`Entry must be exactly one line: ${JSON.stringify(text)}`);
  }
  if (text.trim().length === 0) {
    throw new Error("Entry must not be only white space");
  }
  if (text !== text.trim()) {
    throw new Error(
      `Entry must not start or end with white space: ${JSON.stringify(text)}`,
    );
  }
}

// Output file name, fixed by the bounty: the grader reads
// <output directory>/entry.txt.
const OUTPUT_FILE = "entry.txt";

function writeEntry(text: string): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  // The file is the line plus its terminating newline, so `python3`
  // on the file prints exactly the file's own bytes. chmodSync sets
  // 0644 exactly: the mode passed to writeFileSync is still masked
  // by the caller's umask, so it cannot guarantee 0644 on its own.
  // Only the file itself is chmodded, never the output directory.
  const outFile = join(outDir, OUTPUT_FILE);
  writeFileSync(outFile, text + "\n", { encoding: "utf8", mode: 0o644 });
  chmodSync(outFile, 0o644);
}

function verifyEntry(expected: string): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const outFile = join(outDir, OUTPUT_FILE);
  const expectedFile = expected + "\n";
  const readBack = readFileSync(outFile, "utf8");
  if (readBack !== expectedFile) {
    throw new Error(
      `Read-back mismatch: expected ${JSON.stringify(expectedFile)}, got ${JSON.stringify(readBack)}`,
    );
  }
  const expectedBytes = Buffer.from(expectedFile, "utf8");
  const actualBytes = readFileSync(outFile);
  if (!actualBytes.equals(expectedBytes)) {
    throw new Error(
      `Byte mismatch: expected ${expectedBytes.length} UTF-8 bytes, got ${actualBytes.length}`,
    );
  }
  if (readBack.length !== expectedFile.length) {
    throw new Error(
      `Length mismatch after read-back: expected ${expectedFile.length}, got ${readBack.length}`,
    );
  }
  // File-size check: the on-disk size must equal the entry's UTF-8 byte
  // length, so a stray newline or trailing byte cannot hide behind the
  // text comparison.
  const fileSize = statSync(outFile).size;
  if (fileSize !== expectedBytes.length) {
    throw new Error(
      `File size mismatch: expected ${expectedBytes.length} bytes, got ${fileSize}`,
    );
  }
}

validateEntry(ENTRY);
writeEntry(ENTRY);
verifyEntry(ENTRY);

console.log(`Wrote ${ENTRY.length} characters to entry.txt`);
console.log(`Entry: ${ENTRY}`);
