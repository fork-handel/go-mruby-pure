#!/usr/bin/env node
/**
 * Generate/validate WatermelonDB schema coverage against OpenCloud Web API schemas.
 *
 * - Parses OpenCloud Web (opencloud-web repo) generated Graph API TS:
 *   packages/web-client/src/graph/generated/api.ts
 * - Produces a coverage report comparing API entities to plaat.fm DB tables
 *   (packages/core/database/schema/server/table_schemas/*, src/constants/database.ts)
 * - Optionally emits generated schema stub files under packages/core/database/schema/server/table_schemas/opencloud/_generated/
 *
 * Usage (from plaat.fm root):
 *   node hack/generate-opencloud-schemas.mjs
 *   node hack/generate-opencloud-schemas.mjs --write
 *   node hack/generate-opencloud-schemas.mjs --source ~/src/opencloud-web/packages/web-client/src/graph/generated/api.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PLAAT_FM_ROOT = path.resolve(__dirname, '..');
const DEFAULT_OPEN_CLOUD_WEB = path.join(os.homedir(), 'src', 'opencloud-web');
const DEFAULT_GRAPH_API_TS = path.join(
  DEFAULT_OPEN_CLOUD_WEB,
  'packages/web-client/src/graph/generated/api.ts'
);

function expandHome(p) {
  if (!p) return p;
  if (p.startsWith('~/')) return path.join(os.homedir(), p.slice(2));
  return p;
}

function parseArgs(argv) {
  const args = {
    source: DEFAULT_GRAPH_API_TS,
    write: false,
    outDir: path.join(PLAAT_FM_ROOT, 'hack/opencloud-generated-schemas'),
    reportOnly: true,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--source' && argv[i + 1]) {
      args.source = expandHome(argv[++i]);
    } else if (a === '--write') {
      args.write = true;
      args.reportOnly = false;
    } else if (a === '--out' && argv[i + 1]) {
      args.outDir = expandHome(argv[++i]);
    } else if (a === '--help' || a === '-h') {
      console.log(
        `Usage: node hack/generate-opencloud-schemas.mjs [--source <path-to-api.ts>] [--write] [--out <dir>]\n` +
          `Default source: ${DEFAULT_GRAPH_API_TS}\n`
      );
      process.exit(0);
    }
  }
  return args;
}

// Extract top-level exported interfaces from a TS file (best-effort parser).
function extractInterfaces(tsContent) {
  const interfaces = new Map(); // name -> { name, props: Array<{name, optional, typeLine}> }
  // Match: export interface Foo { ... }
  const re = /^export\s+interface\s+(\w+)\s*\{/gm;
  let m;
  while ((m = re.exec(tsContent)) !== null) {
    const name = m[1];
    const start = m.index + m[0].length;
    // Find matching closing brace for this interface (naive depth count)
    let depth = 1;
    let i = start;
    while (i < tsContent.length && depth > 0) {
      const ch = tsContent[i];
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
      i++;
    }
    const body = tsContent.slice(start, i - 1);
    const props = [];
    // Split by lines, extract prop lines like: 'id'?: string; or name?: Type;
    for (const line of body.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('/**') || trimmed.startsWith('*') || trimmed.startsWith('*/')) continue;
      // Match: 'prop'?: Type; or prop?: Type; or "prop"?: Type;
      const propMatch = trimmed.match(/^['"]?([@a-zA-Z0-9_.]+)['"]?\??\s*:\s*(.+);?\s*$/);
      if (propMatch) {
        const propName = propMatch[1];
        const optional = trimmed.includes('?:');
        const typeLine = propMatch[2].trim().replace(/;$/, '');
        props.push({ name: propName, optional, type: typeLine });
      }
    }
    interfaces.set(name, { name, props });
  }
  return interfaces;
}

// Extract exported type aliases (simple ones)
function extractTypeAliases(tsContent) {
  const aliases = new Map();
  const re = /^export\s+type\s+(\w+)\s*=\s*(.+);$/gm;
  let m;
  while ((m = re.exec(tsContent)) !== null) {
    aliases.set(m[1], m[2].trim());
  }
  return aliases;
}

// OpenCloud Graph API entities -> existing WatermelonDB tables in plaat.fm
// This mapping is the canonical "what we persist" mapping.
const PLAAT_FM_TABLES = {
  // from src/constants/database.ts MM_TABLES.SERVER
  System: 'System',
  Config: 'Config',
  User: 'User',
  Drive: 'Drive',
  Resource: 'Resource', // corresponds to DriveItem
  Share: 'Share',
  Tag: 'Tag',
  ResourceTag: 'ResourceTag',
  Activity: 'Activity',
  Group: 'Group',
  GroupMembership: 'GroupMembership',
  Application: 'Application',
};

// Map Graph API interface names to our table keys.
// Only entities we persist locally as WatermelonDB tables.
const GRAPH_TO_TABLE = {
  User: 'User',
  Drive: 'Drive',
  DriveItem: 'Resource',
  Group: 'Group',
  Activity: 'Activity',
  Application: 'Application',
  Permission: 'Share', // LibreGraph Permission -> local Share table
};

// Tables that are local-only (no direct 1:1 Graph interface) but must exist.
const LOCAL_ONLY_TABLES = {
  System: 'Key-value system state (local)',
  Config: 'Server config cache (local)',
  Tag: 'Tag labels (from Graph tag endpoints, simple local shape)',
  ResourceTag: 'Resource<->Tag junction (local)',
  GroupMembership: 'Group<->User junction (local)',
};

// Collect other schema files in opencloud-web (non-generated) for reporting
function findOtherSchemaFiles(root) {
  const results = [];
  const walk = (dir) => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name === 'node_modules' || e.name === 'dist' || e.name === '.git') continue;
        walk(full);
      } else {
        const rel = path.relative(root, full);
        if (
          /schema\.ts$/i.test(e.name) ||
          /schemas\.ts$/i.test(e.name) ||
          /types\.ts$/i.test(e.name) ||
          /openapi/i.test(e.name) ||
          /swagger/i.test(e.name)
        ) {
          // exclude generated graph api to avoid duplicates
          if (rel.includes('graph/generated/api.ts')) continue;
          results.push(rel);
        }
      }
    }
  };
  walk(root);
  return results.sort();
}

function toSnakeCase(str) {
  return str
    .replace(/@/g, '')
    .replace(/[.]/g, '_')
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[-\s]+/g, '_')
    .toLowerCase();
}

function toPascalCase(str) {
  return str.replace(/(^|[_\s-])(\w)/g, (_, __, c) => c.toUpperCase());
}

// Per-table overrides: id field name, indexed fields, flattened fields, skip fields
const TABLE_OVERRIDES = {
  User: {
    idField: { api: 'id', column: 'remote_id' },
    indexed: ['remote_id', 'mail', 'on_premises_sam_account_name'],
    forceJson: ['appRoleAssignments', 'drives', 'drive', 'identities', 'memberOf', 'passwordProfile', 'signInActivity'],
  },
  Drive: {
    idField: { api: 'id', column: 'drive_id' },
    indexed: ['drive_id', 'drive_type', 'drive_alias', 'owner_id'],
    flatten: {
      'quota.total': { column: 'quota_total', type: 'number', optional: true },
      'quota.used': { column: 'quota_used', type: 'number', optional: true },
      'quota.remaining': { column: 'quota_remaining', type: 'number', optional: true },
      'quota.state': { column: 'quota_state', type: 'string', optional: true },
      'quota.deleted': { column: 'quota_deleted', type: 'number', optional: true },
      'owner.id': { column: 'owner_id', type: 'string', optional: true },
      'owner.displayName': { column: 'owner_display_name', type: 'string', optional: true },
      'root.id': { column: 'root_id', type: 'string', optional: true },
      'root.webDavUrl': { column: 'root_web_dav_url', type: 'string', optional: true },
    },
    forceJson: ['createdBy', 'lastModifiedBy', 'owner', 'quota', 'items', 'root', 'special'],
    rename: { eTag: 'etag', driveType: 'drive_type', driveAlias: 'drive_alias' },
  },
  Resource: {
    idField: { api: 'id', column: 'remote_id' },
    indexed: ['remote_id', 'drive_id', 'parent_remote_id', 'path', 'is_folder', 'deleted_state'],
    extraColumns: [
      { name: 'drive_id', type: 'string', isIndexed: true },
      { name: 'parent_remote_id', type: 'string', isOptional: true, isIndexed: true },
      { name: 'parent_path', type: 'string', isOptional: true },
      { name: 'path', type: 'string', isIndexed: true },
      { name: 'is_folder', type: 'boolean', isIndexed: true },
    ],
    forceJson: [
      'file', 'folder', 'image', 'photo', 'audio', 'video', 'location', 'root', 'specialFolder', 'remoteItem',
      'thumbnails', 'permissions', 'children', 'parentReference', 'createdBy', 'lastModifiedBy', 'deleted',
      'pendingOperations', 'fileSystemInfo', 'trash', 'lockInfo',
    ],
    rename: {
      eTag: 'etag', cTag: 'ctag', webDavUrl: 'web_dav_url', webUrl: 'web_url',
      '@microsoft.graph.downloadUrl': 'download_url',
      '@UI.Hidden': 'hidden',
      '@libre.graph.me.following': 'me_following',
      '@libre.graph.tags': 'tags',
      '@libre.graph.permissions.actions.allowedValues': 'permissions_actions',
      '@libre.graph.shareTypes': 'share_types',
      '@libre.graph.motionPhoto': 'motion_photo',
      '@libre.graph.livePhoto': 'live_photo',
      '@client.synchronize': 'client_synchronize',
    },
  },
  Group: {
    idField: { api: 'id', column: 'remote_id' },
    indexed: ['remote_id'],
    forceJson: ['groupTypes', 'members', 'members@odata.bind'],
    rename: { groupTypes: 'group_types', 'members@odata.bind': 'members_odata_bind' },
  },
  Activity: {
    idField: { api: 'id', column: 'activity_id' },
    indexed: ['activity_id'],
    forceJson: ['times', 'template'],
  },
  Application: {
    idField: { api: 'id', column: 'application_id' },
    indexed: ['application_id'],
    forceJson: ['appRoles'],
    rename: { appRoles: 'app_roles' },
  },
  Share: {
    // Share in our DB is a permission/share representation; mapped loosely
    idField: { api: 'id', column: 'remote_id' },
    indexed: ['remote_id', 'resource_id', 'drive_id'],
    forceJson: ['roles', 'grantedToV2', 'link', 'invitation', '@libre.graph.permissions.actions'],
    rename: { grantedToV2: 'granted_to_v2', '@libre.graph.permissions.actions': 'libre_graph_permissions_actions' },
  },
  Tag: {
    idField: { api: 'id', column: 'tag' },
    indexed: ['tag'],
  },
};

function tsTypeToWatermelon(tsType, propName) {
  const t = tsType.replace(/\s+/g, ' ').trim();
  if (t === 'string') return { type: 'string', json: false };
  if (t === 'number') return { type: 'number', json: false };
  if (t === 'boolean') return { type: 'boolean', json: false };
  if (t.startsWith('Array<') || t.endsWith('[]')) return { type: 'string', json: true };
  if (t.startsWith('{') || t.includes('|') || /^[A-Z]/.test(t)) {
    // enum-like string unions of literals? treat simple literal unions as string
    if (/^'(?:[^']+)'(\s*\|\s*'(?:[^']+)')*$/.test(t)) return { type: 'string', json: false };
    return { type: 'string', json: true };
  }
  return { type: 'string', json: true };
}

function sanitizeColumnName(name, overrides) {
  if (overrides?.rename?.[name]) return overrides.rename[name];
  return toSnakeCase(name);
}

function generateTableSchema(tableKey, ifaceName, iface, allInterfaces) {
  const overrides = TABLE_OVERRIDES[tableKey] || {};
  const tableConst = tableKey.toUpperCase(); // matches MM_TABLES.SERVER key naming convention mostly
  const columns = [];
  const seen = new Set();

  const addCol = (col) => {
    if (seen.has(col.name)) return;
    seen.add(col.name);
    columns.push(col);
  };

  // ID field
  const idApi = overrides.idField?.api || 'id';
  const idCol = overrides.idField?.column || 'remote_id';
  addCol({ name: idCol, type: 'string', isIndexed: true, comment: `from ${ifaceName}.${idApi}` });

  // Extra columns (hand-defined for complex mappings)
  for (const ec of overrides.extraColumns || []) addCol({ ...ec });

  // Flattened fields
  for (const [apiPath, spec] of Object.entries(overrides.flatten || {})) {
    addCol({ name: spec.column, type: spec.type, isOptional: spec.optional, isIndexed: spec.indexed, comment: `flattened ${apiPath}` });
  }

  for (const prop of iface.props) {
    if (prop.name === idApi) continue;
    const colName = sanitizeColumnName(prop.name, overrides);
    if (seen.has(colName)) continue;
    // Skip flattened roots if we have explicit flatten entries
    const isFlattenRoot = Object.keys(overrides.flatten || {}).some((k) => k.startsWith(prop.name + '.'));
    if (isFlattenRoot) continue;

    const forceJson = (overrides.forceJson || []).includes(prop.name);
    const wm = forceJson ? { type: 'string', json: true } : tsTypeToWatermelon(prop.type, prop.name);
    const col = {
      name: colName,
      type: wm.type,
      isOptional: prop.optional || !['string', 'number', 'boolean'].includes(wm.type) ? true : prop.optional,
    };
    if ((overrides.indexed || []).includes(colName)) col.isIndexed = true;
    if (wm.json) col.comment = `json ${prop.type}`;
    addCol(col);
  }

  // Standard metadata columns
  addCol({ name: 'raw_json', type: 'string' });
  addCol({ name: 'last_fetched_at', type: 'number' });

  // Emit file
  const lines = [];
  lines.push("import {tableSchema} from '@nozbe/watermelondb';");
  lines.push('');
  lines.push("import {MM_TABLES} from '@plaatfm/core/constants/database';");
  lines.push('');
  lines.push(`const {${tableConst}} = MM_TABLES.SERVER;`);
  lines.push('');
  lines.push('/**');
  lines.push(` * Generated from OpenCloud Web Graph API interface: ${ifaceName}`);
  lines.push(` * Source: packages/web-client/src/graph/generated/api.ts`);
  lines.push(' * Review and adjust before replacing hand-written schemas.');
  lines.push(' */');
  lines.push('export default tableSchema({');
  lines.push(`    name: ${tableConst},`);
  lines.push('    columns: [');
  for (const col of columns) {
    const parts = [`name: '${col.name}'`, `type: '${col.type}'`];
    if (col.isOptional) parts.push('isOptional: true');
    if (col.isIndexed) parts.push('isIndexed: true');
    let line = `        {${parts.join(', ')}},`;
    if (col.comment) line += ` // ${col.comment}`;
    lines.push(line);
  }
  lines.push('    ],');
  lines.push('});');
  lines.push('');
  return lines.join('\n');
}

function generateIndex(generated) {
  const lines = [];
  for (const g of generated) {
    lines.push(`export {default as ${g.table}Schema} from './${toSnakeCase(g.table)}';`);
  }
  lines.push('');
  return lines.join('\n');
}

function main() {
  const args = parseArgs(process.argv);

  console.log('=== OpenCloud Web API Schema → plaat.fm DB Schema Generator/Checker ===\n');
  console.log(`plaat.fm root: ${PLAAT_FM_ROOT}`);
  console.log(`OpenCloud Web graph api.ts (source): ${args.source}`);
  if (!fs.existsSync(args.source)) {
    console.error(`\nERROR: Source file not found: ${args.source}`);
    console.error('Tip: pass --source /path/to/opencloud-web/packages/web-client/src/graph/generated/api.ts');
    process.exit(1);
  }

  const apiContent = fs.readFileSync(args.source, 'utf8');
  const interfaces = extractInterfaces(apiContent);
  const typeAliases = extractTypeAliases(apiContent);

  console.log(`\nParsed Graph API (generated): ${interfaces.size} interfaces, ${typeAliases.size} type aliases\n`);

  // Report: map Graph entities to tables
  console.log('--- Mapping: Graph API entities -> plaat.fm WatermelonDB tables (existing) ---');
  const mapped = [];
  const unmapped = [];
  for (const [ifaceName] of interfaces) {
    if (GRAPH_TO_TABLE[ifaceName]) {
      mapped.push({ iface: ifaceName, table: GRAPH_TO_TABLE[ifaceName] });
    }
  }
  // Show a few unmapped "data model" interfaces that might be relevant
  const interestingUnmapped = [];
  for (const [ifaceName] of interfaces) {
    if (!GRAPH_TO_TABLE[ifaceName]) {
      // Heuristic: likely data model interfaces (not params/responses)
      if (
        /^(Drive|User|Group|Activity|Application|Share|Permission|Tag|Invite|Link|File|Folder|Resource|Item|Quota|Identity|Member)/.test(
          ifaceName
        ) &&
        !/^(CollectionOf|DriveItem\w+|.*Request|.*Response|.*Body|.*Error|.*Filter|.*Query)/.test(ifaceName)
      ) {
        interestingUnmapped.push(ifaceName);
      }
    }
  }
  for (const m of mapped) {
    console.log(`  ✓ ${m.iface} -> table ${m.table}`);
  }
  console.log(`\nMapped: ${mapped.length} interface(s).`);
  console.log(`\nLocal-only tables (no direct Graph interface mapping):`);
  for (const [t, reason] of Object.entries(LOCAL_ONLY_TABLES)) {
    console.log(`  - ${t}: ${reason}`);
  }
  console.log(`\nInteresting unmapped (potentially relevant) API interfaces (sample):`);
  for (const n of interestingUnmapped.slice(0, 40)) {
    console.log(`  - ${n}`);
  }
  if (interestingUnmapped.length > 40) {
    console.log(`  ... (${interestingUnmapped.length - 40} more)`);
  }

  // Read existing plaat.fm table schema files
  const tablesDir = path.join(PLAAT_FM_ROOT, 'packages/core/database/schema/server/table_schemas');
  const existingSchemaFiles = fs
    .readdirSync(tablesDir)
    .filter((f) => f.endsWith('.ts') && f !== 'index.ts')
    .sort();

  console.log('\n--- Existing plaat.fm server table schema files ---');
  for (const f of existingSchemaFiles) {
    console.log(`  - ${f}`);
  }

  // Read constants/database.ts for table names
  const dbConstantsPath = path.join(PLAAT_FM_ROOT, 'src/constants/database.ts');
  if (fs.existsSync(dbConstantsPath)) {
    const dbConst = fs.readFileSync(dbConstantsPath, 'utf8');
    const match = dbConst.match(/SERVER:\s*\{([\s\S]*?)\},/);
    if (match) {
      console.log('\n--- MM_TABLES.SERVER entries (from src/constants/database.ts) ---');
      console.log(match[1].trim());
    }
  }

  // Scan other OpenCloud Web schema/type files (non-generated)
  console.log('\n--- Other OpenCloud Web schema/type files (for context) ---');
  const otherSchemas = findOtherSchemaFiles(DEFAULT_OPEN_CLOUD_WEB);
  const shown = otherSchemas.slice(0, 60);
  for (const f of shown) {
    console.log(`  - ${f}`);
  }
  if (otherSchemas.length > shown.length) {
    console.log(`  ... (${otherSchemas.length - shown.length} more)`);
  }

  // Check for missing tables: MM_TABLES.SERVER vs existing schema files vs registered
  const mmTablesMatch = fs.existsSync(dbConstantsPath)
    ? fs.readFileSync(dbConstantsPath, 'utf8').match(/SERVER:\s*\{([\s\S]*?)\},/)
    : null;
  const mmTableKeys = [];
  if (mmTablesMatch) {
    const reKv = /([A-Z0-9_]+)\s*:\s*'([^']+)'/g;
    let kv;
    while ((kv = reKv.exec(mmTablesMatch[1])) !== null) mmTableKeys.push({ key: kv[1], name: kv[2] });
  }
  const existingNames = new Set(existingSchemaFiles.map((f) => f.replace(/\.ts$/, '')));
  console.log('\n--- Table coverage check (MM_TABLES.SERVER) ---');
  for (const t of mmTableKeys) {
    const fileName = toSnakeCase(t.key);
    const hasFile = existingNames.has(fileName) || existingNames.has(t.name.toLowerCase());
    const mappedFromApi = Object.values(GRAPH_TO_TABLE).includes(t.name);
    const localOnly = !!LOCAL_ONLY_TABLES[t.name];
    const status = hasFile ? 'OK' : 'MISSING FILE';
    const origin = mappedFromApi ? 'api-mapped' : localOnly ? 'local-only' : 'unknown';
    console.log(`  [${status}] ${t.key} (${t.name}) file=${fileName}.ts origin=${origin}`);
  }

  // Column diff for mapped tables
  console.log('\n--- Column diff (existing schema vs generated-from-API) ---');
  const parseColumnsFromFile = (filePath) => {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const cols = [];
      const re = /name:\s*'([^']+)'/g;
      let cm;
      while ((cm = re.exec(content)) !== null) cols.push(cm[1]);
      return cols;
    } catch {
      return [];
    }
  };

  // Generate WatermelonDB schema stubs for mapped entities
  const generated = [];
  for (const m of mapped) {
    const iface = interfaces.get(m.iface);
    if (!iface) continue;
    const content = generateTableSchema(m.table, m.iface, iface, interfaces);
    generated.push({ table: m.table, iface: m.iface, content });
  }

  for (const g of generated) {
    const existingPath = path.join(tablesDir, `${toSnakeCase(g.table)}.ts`);
    const existingCols = parseColumnsFromFile(existingPath);
    const genCols = [];
    const re = /name:\s*'([^']+)'/g;
    let cm;
    while ((cm = re.exec(g.content)) !== null) genCols.push(cm[1]);
    const existingSet = new Set(existingCols);
    const genSet = new Set(genCols);
    const missingInExisting = genCols.filter((c) => !existingSet.has(c));
    const extraInExisting = existingCols.filter((c) => !genSet.has(c));
    console.log(`\n  ${g.table} (${g.iface})`);
    console.log(`    existing: ${existingCols.length} cols, generated: ${genCols.length} cols`);
    if (missingInExisting.length) console.log(`    missing in existing: ${missingInExisting.join(', ')}`);
    if (extraInExisting.length) console.log(`    extra in existing (hand-crafted/flattened): ${extraInExisting.join(', ')}`);
    if (!missingInExisting.length && !extraInExisting.length) console.log('    exact match');
  }

  // Emit a simple generated JSON summary for downstream tooling
  const summary = {
    generatedAt: new Date().toISOString(),
    source: args.source,
    plaatFmRoot: PLAAT_FM_ROOT,
    parsed: {
      interfaceCount: interfaces.size,
      typeAliasCount: typeAliases.size,
      mappedCount: mapped.length,
    },
    mapped,
    interestingUnmappedSample: interestingUnmapped.slice(0, 80),
    existingTableSchemaFiles: existingSchemaFiles,
    generatedTables: generated.map((g) => g.table),
  };

  const summaryPath = path.join(PLAAT_FM_ROOT, 'hack', 'opencloud-schema-coverage.json');
  fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2) + '\n', 'utf8');
  console.log(`\nWrote coverage summary: ${path.relative(PLAAT_FM_ROOT, summaryPath)}`);

  if (args.write) {
    fs.mkdirSync(args.outDir, { recursive: true });
    console.log(`\n--write enabled. Generated output dir: ${path.relative(PLAAT_FM_ROOT, args.outDir)}`);
    for (const g of generated) {
      const fileName = `${toSnakeCase(g.table)}.ts`;
      const outPath = path.join(args.outDir, fileName);
      fs.writeFileSync(outPath, g.content, 'utf8');
      console.log(`  wrote ${path.relative(PLAAT_FM_ROOT, outPath)}`);
    }
    // Write index
    const indexContent = generateIndex(generated);
    const indexPath = path.join(args.outDir, 'index.ts');
    fs.writeFileSync(indexPath, indexContent, 'utf8');
    console.log(`  wrote ${path.relative(PLAAT_FM_ROOT, indexPath)}`);
  } else {
    console.log(`\nDry run (no schema files written). Re-run with --write to generate stubs into ${path.relative(PLAAT_FM_ROOT, args.outDir)}.`);
    console.log('Preview (first generated table):\n');
    if (generated[0]) {
      console.log(generated[0].content.split('\n').slice(0, 60).join('\n'));
    }
  }
}

main();