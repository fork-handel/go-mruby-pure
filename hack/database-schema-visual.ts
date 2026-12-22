#!/usr/bin/env tsx
/**
 * Compile the WatermelonDB schemas (app + server) into a SQLite database so
 * tbls can render an ER diagram and per-table docs.
 *
 * WatermelonDB schemas are TypeScript declarations, not a live SQL schema, so
 * this builds a logical SQLite mirror: declared tables/columns/types/nullability,
 * indexes, plus foreign keys inferred from each model's `static associations`
 * (`belongs_to` entries). WatermelonDB's internal columns (`id`, `_status`,
 * `_changed`) and `local_storage` table are omitted.
 *
 * Usage:
 *   pnpm exec tsx hack/database-schema-visual.ts [--out <sqlite-file>]
 *   tbls doc --rm-dist
 */

import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {schema as appSchema} from '@plaatfm/core/database/schema/app';
import {serverSchema} from '@plaatfm/core/database/schema/server';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_OUT = path.join(ROOT, 'artifacts/database-schema/schema.db');

const SERVER_TABLES: Record<string, string> = MM_TABLES.SERVER;
const MODELS_DIR = path.join(ROOT, 'packages/core/database/models/server');

type Column = {
    name: string;
    type: string;
    isOptional?: boolean;
    isIndexed?: boolean;
};

type Table = {
    name: string;
    columns: Record<string, Column>;
};

type ForeignKey = {
    table: string;
    column: string;
    targetTable: string;
};

function parseArgs(): {out: string} {
    let out = DEFAULT_OUT;
    const argv = process.argv.slice(2);
    for (let i = 0; i < argv.length; i++) {
        if (argv[i] === '--out' && argv[i + 1]) {
            out = path.resolve(argv[++i]);
        } else if (argv[i] === '--help' || argv[i] === '-h') {
            console.log('Usage: pnpm exec tsx hack/database-schema-visual.ts [--out <sqlite-file>]');
            process.exit(0);
        }
    }
    return {out};
}

/** Map model files' `static associations` belongs_to entries to FKs. */
function collectForeignKeys(tables: Map<string, Table>): ForeignKey[] {
    const fks = new Map<string, ForeignKey>();

    for (const file of fs.readdirSync(MODELS_DIR)) {
        if (!file.endsWith('.ts') || file === 'index.ts') continue;
        const source = fs.readFileSync(path.join(MODELS_DIR, file), 'utf8');

        const localNames = new Map<string, string>();
        for (const match of source.matchAll(/const\s*\{([^}]*)\}\s*=\s*MM_TABLES\.SERVER/g)) {
            for (const raw of match[1].split(',')) {
                const name = raw.trim();
                if (name && SERVER_TABLES[name]) localNames.set(name, SERVER_TABLES[name]);
            }
        }

        const tableIdent = source.match(/static\s+table\s*=\s*(\w+)/)?.[1];
        const sourceTable = tableIdent
            ? (localNames.get(tableIdent) ?? SERVER_TABLES[tableIdent])
            : undefined;
        if (!sourceTable) continue;

        const assocStart = source.indexOf('static associations');
        if (assocStart === -1) continue;
        const open = source.indexOf('{', assocStart);
        if (open === -1) continue;
        let depth = 1;
        let i = open + 1;
        while (i < source.length && depth > 0) {
            if (source[i] === '{') depth++;
            else if (source[i] === '}') depth--;
            i++;
        }
        const block = source.slice(open + 1, i - 1);

        for (const entry of block.matchAll(/\[(\w+)\]\s*:\s*\{([^{}]*)\}/g)) {
            const [, targetIdent, spec] = entry;
            if (!/type\s*:\s*['"]belongs_to['"]/.test(spec)) continue;
            const column = spec.match(/key\s*:\s*['"](\w+)['"]/)?.[1];
            const targetTable = localNames.get(targetIdent) ?? SERVER_TABLES[targetIdent];
            if (!column || !targetTable) continue;

            if (!tables.has(sourceTable) || !tables.get(sourceTable)?.columns[column]) {
                console.warn(`skipping FK ${sourceTable}.${column}: column/table missing from schema`);
                continue;
            }
            if (!tables.has(targetTable)) {
                console.warn(`skipping FK ${sourceTable}.${column} -> ${targetTable}: target table missing`);
                continue;
            }
            fks.set(`${sourceTable}.${column}->${targetTable}`, {table: sourceTable, column, targetTable});
        }
    }

    return [...fks.values()].sort(
        (a, b) => a.table.localeCompare(b.table) || a.column.localeCompare(b.column),
    );
}

function sqlType(type: string): string {
    switch (type) {
        case 'string':
            return 'TEXT';
        case 'number':
            return 'REAL';
        case 'boolean':
            return 'BOOLEAN';
        default:
            throw new Error(`unsupported WatermelonDB column type: ${type}`);
    }
}

function quote(identifier: string): string {
    return `"${identifier.replaceAll('"', '""')}"`;
}

function buildDatabase(outPath: string): {tables: number; columns: number; fks: number} {
    const tables = new Map<string, Table>();
    for (const schema of [appSchema, serverSchema]) {
        for (const table of Object.values(schema.tables) as Table[]) {
            tables.set(table.name, table);
        }
    }
    const fks = collectForeignKeys(tables);

    fs.mkdirSync(path.dirname(outPath), {recursive: true});
    fs.rmSync(outPath, {force: true});
    const db = new DatabaseSync(outPath);
    db.exec('PRAGMA foreign_keys = ON;');

    let columnCount = 0;
    for (const table of tables.values()) {
        const columns = Object.values(table.columns);
        const defs: string[] = ['"id" TEXT PRIMARY KEY NOT NULL'];
        for (const column of columns) {
            const notNull = column.isOptional ? '' : ' NOT NULL';
            defs.push(`${quote(column.name)} ${sqlType(column.type)}${notNull}`);
            columnCount++;
        }
        for (const fk of fks.filter((f) => f.table === table.name)) {
            defs.push(
                `FOREIGN KEY (${quote(fk.column)}) REFERENCES ${quote(fk.targetTable)} ("id")`,
            );
        }
        db.exec(`CREATE TABLE ${quote(table.name)} (${defs.join(', ')});`);
        for (const column of columns) {
            if (column.isIndexed) {
                db.exec(
                    `CREATE INDEX ${quote(`${table.name}_${column.name}`)} ON ${quote(table.name)} (${quote(column.name)});`,
                );
            }
        }
    }
    db.close();

    return {tables: tables.size, columns: columnCount, fks: fks.length};
}

const {out} = parseArgs();
const stats = buildDatabase(out);
console.log(
    `wrote ${path.relative(ROOT, out)} (${stats.tables} tables, ${stats.columns} columns, ${stats.fks} relations)`,
);
