"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.splitSqlStatements = splitSqlStatements;
require("dotenv/config");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
/**
 * Splits a PostgreSQL SQL script into standalone executable statements,
 * preserving dollar-quoted blocks (e.g., DO $$ ... END $$;), string literals,
 * quoted identifiers, and comments.
 */
function splitSqlStatements(sql) {
    const statements = [];
    let current = '';
    let i = 0;
    while (i < sql.length) {
        const ch = sql[i];
        const next = sql[i + 1];
        // Single-line comment: -- ... \n
        if (ch === '-' && next === '-') {
            const newlineIdx = sql.indexOf('\n', i);
            if (newlineIdx === -1) {
                current += sql.slice(i);
                break;
            }
            current += sql.slice(i, newlineIdx + 1);
            i = newlineIdx + 1;
            continue;
        }
        // Block comment: /* ... */
        if (ch === '/' && next === '*') {
            const endIdx = sql.indexOf('*/', i + 2);
            if (endIdx === -1) {
                current += sql.slice(i);
                break;
            }
            current += sql.slice(i, endIdx + 2);
            i = endIdx + 2;
            continue;
        }
        // Single-quoted string literal: '...'
        if (ch === "'") {
            let j = i + 1;
            while (j < sql.length) {
                if (sql[j] === "'" && sql[j + 1] === "'") {
                    j += 2;
                    continue;
                }
                if (sql[j] === "'") {
                    j += 1;
                    break;
                }
                j += 1;
            }
            current += sql.slice(i, j);
            i = j;
            continue;
        }
        // Double-quoted identifier: "..."
        if (ch === '"') {
            let j = i + 1;
            while (j < sql.length) {
                if (sql[j] === '"' && sql[j + 1] === '"') {
                    j += 2;
                    continue;
                }
                if (sql[j] === '"') {
                    j += 1;
                    break;
                }
                j += 1;
            }
            current += sql.slice(i, j);
            i = j;
            continue;
        }
        // Dollar-quoted block: $tag$...$tag$ or $$...$$
        if (ch === '$') {
            const match = sql.slice(i).match(/^\$([A-Za-z_][A-Za-z0-9_]*)?\$/);
            if (match) {
                const tag = match[0];
                const closeIdx = sql.indexOf(tag, i + tag.length);
                if (closeIdx !== -1) {
                    current += sql.slice(i, closeIdx + tag.length);
                    i = closeIdx + tag.length;
                    continue;
                }
            }
        }
        // Statement terminator outside quotes/blocks
        if (ch === ';') {
            const trimmed = stripLeadingComments(current).trim();
            if (trimmed.length > 0) {
                statements.push(trimmed);
            }
            current = '';
            i += 1;
            continue;
        }
        current += ch;
        i += 1;
    }
    const trailing = stripLeadingComments(current).trim();
    if (trailing.length > 0) {
        statements.push(trailing);
    }
    return statements;
}
function stripLeadingComments(sql) {
    let out = sql.trimStart();
    while (out.length > 0) {
        if (out.startsWith('--')) {
            const nl = out.indexOf('\n');
            out = nl === -1 ? '' : out.slice(nl + 1).trimStart();
        }
        else if (out.startsWith('/*')) {
            const end = out.indexOf('*/');
            out = end === -1 ? '' : out.slice(end + 2).trimStart();
        }
        else {
            break;
        }
    }
    return out;
}
async function runMigrations() {
    const migrationsDir = path_1.default.resolve(__dirname, '../../migrations');
    if (!fs_1.default.existsSync(migrationsDir)) {
        throw new Error(`Migrations directory not found: ${migrationsDir}`);
    }
    await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
    const appliedRows = await prisma.$queryRawUnsafe('SELECT filename FROM schema_migrations ORDER BY filename ASC');
    const applied = new Set(appliedRows.map((row) => row.filename));
    const files = fs_1.default
        .readdirSync(migrationsDir)
        .filter((file) => file.toLowerCase().endsWith('.sql'))
        .sort((a, b) => a.localeCompare(b));
    if (files.length === 0) {
        console.log('ℹ️ No SQL migration files found.');
        return;
    }
    let newlyAppliedCount = 0;
    for (const filename of files) {
        if (applied.has(filename)) {
            console.log(`⏭️  Already applied: ${filename}`);
            continue;
        }
        const filePath = path_1.default.join(migrationsDir, filename);
        const sqlContent = fs_1.default.readFileSync(filePath, 'utf8');
        const statements = splitSqlStatements(sqlContent);
        console.log(`🚀 Applying migration: ${filename} (${statements.length} statements)...`);
        await prisma.$transaction(async (tx) => {
            for (const stmt of statements) {
                await tx.$executeRawUnsafe(stmt);
            }
            await tx.$executeRaw `
          INSERT INTO schema_migrations (filename)
          VALUES (${filename})
        `;
        }, { timeout: 30000 });
        newlyAppliedCount += 1;
        console.log(`✅ Applied: ${filename}`);
    }
    console.log(`✨ SQL migrations complete (${newlyAppliedCount} newly applied, ${files.length} total).`);
}
if (require.main === module) {
    runMigrations()
        .catch((err) => {
        console.error('❌ Migration failed:', err);
        process.exitCode = 1;
    })
        .finally(async () => {
        await prisma.$disconnect();
    });
}
