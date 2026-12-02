// node:sqlite ships with Node 22.5+, but the project's @types/node is v20.
// Only the part import-tafseer.ts uses; delete this file after upgrading @types/node.
declare module "node:sqlite" {
  export class DatabaseSync {
    constructor(path: string, options?: { readOnly?: boolean });
    prepare(sql: string): { all(...params: unknown[]): unknown[] };
    close(): void;
  }
}
