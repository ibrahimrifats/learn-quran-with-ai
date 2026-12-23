/**
 * Writes a plain ZIP file with Node's own zlib, so the pack build needs no
 * dependency. Deterministic on purpose: entries are sorted and carry a fixed
 * date, so the same input always gives the same bytes and the same SHA-256.
 * Without that, every deploy would look like new data to every phone.
 */
import { crc32, deflateRawSync } from "node:zlib";

export interface ZipEntry {
  /** Forward slashes, relative, e.g. "translations/bengali_rwwad/1.json". */
  path: string;
  body: Buffer;
}

/** 1980-01-01, the earliest date the format can hold. */
const FIXED_DOS_DATE = 0x0021;
const UTF8_NAMES = 0x0800;
const DEFLATE = 8;
const VERSION = 20;
const MAX_ENTRIES = 0xffff;
const MAX_SIZE = 0xffffffff;

function assertSafePath(entryPath: string) {
  const parts = entryPath.split("/");
  if (entryPath.includes("\\") || parts.some((part) => part === "" || part === "." || part === "..")) {
    throw new Error(`Unsafe zip path: ${entryPath}`);
  }
}

export function writeZip(entries: readonly ZipEntry[]): Buffer {
  if (entries.length > MAX_ENTRIES) throw new Error("Too many files for a plain zip");
  const sorted = [...entries].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const local: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;

  for (const [index, { path, body }] of sorted.entries()) {
    assertSafePath(path);
    if (index > 0 && sorted[index - 1].path === path) throw new Error(`Duplicate zip path: ${path}`);
    const name = Buffer.from(path, "utf8");
    const packed = deflateRawSync(body, { level: 9 });

    // The fields both headers share, from "version needed" to "extra length".
    const shared = Buffer.alloc(26);
    shared.writeUInt16LE(VERSION, 0);
    shared.writeUInt16LE(UTF8_NAMES, 2);
    shared.writeUInt16LE(DEFLATE, 4);
    shared.writeUInt16LE(0, 6);
    shared.writeUInt16LE(FIXED_DOS_DATE, 8);
    shared.writeUInt32LE(crc32(body), 10);
    shared.writeUInt32LE(packed.length, 14);
    shared.writeUInt32LE(body.length, 18);
    shared.writeUInt16LE(name.length, 22);

    local.push(Buffer.from("PK\x03\x04", "latin1"), shared, name, packed);

    const madeBy = Buffer.alloc(2);
    madeBy.writeUInt16LE(VERSION, 0);
    // Comment length, disk, attributes: all zero. Then where the file starts.
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(offset, 10);
    central.push(Buffer.from("PK\x01\x02", "latin1"), madeBy, shared, tail, name);

    offset += 4 + shared.length + name.length + packed.length;
  }

  const directory = Buffer.concat(central);
  if (offset + directory.length > MAX_SIZE) throw new Error("Zip is over 4 GB");
  const end = Buffer.alloc(22);
  end.write("PK\x05\x06", 0, "latin1");
  end.writeUInt16LE(sorted.length, 8);
  end.writeUInt16LE(sorted.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, directory, end]);
}
