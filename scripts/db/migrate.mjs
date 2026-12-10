import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";

const shellMigrationUrl = process.env.DATABASE_MIGRATION_URL;
const shellDatabaseUrl = process.env.DATABASE_URL;

if (existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!match || process.env[match[1]]) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[match[1]] = value;
  }
}

const url =
  shellMigrationUrl ||
  process.env.DATABASE_MIGRATION_URL ||
  shellDatabaseUrl ||
  process.env.DATABASE_URL;

if (!url) {
  console.error("Falta DATABASE_MIGRATION_URL o DATABASE_URL.");
  process.exit(1);
}

let host = "URL inválida";
try {
  const parsed = new URL(url);
  host = `${parsed.hostname}:${parsed.port || "5432"}`;
} catch {
  console.error("La URL de la base no es válida.");
  process.exit(1);
}

console.log(`Migraciones contra ${host}`);

const journal = JSON.parse(
  readFileSync("drizzle/meta/_journal.json", "utf8"),
);

const sql = postgres(url, {
  prepare: false,
  max: 1,
  onnotice: (notice) => {
    console.log(`NOTICE ${notice.code ?? ""}: ${notice.message}`);
  },
});

try {
  const applied = await sql`
    select id, created_at
    from drizzle.__drizzle_migrations
    order by created_at
  `;
  const last = applied.at(-1);
  const lastAt = last ? Number(last.created_at) : 0;
  const pending = journal.entries.filter((entry) => entry.when > lastAt);

  console.log(
    `Ya aplicadas: ${applied.length}. Última marca: ${lastAt || "ninguna"}.`,
  );
  if (pending.length === 0) {
    console.log(
      "No hay migraciones nuevas. Si falta branch_offers, la última marca de la base es mayor que 0014 y Drizzle las salta.",
    );
    for (const entry of journal.entries.slice(-4)) {
      console.log(`  ${entry.tag} marca ${entry.when}`);
    }
    process.exit(0);
  }

  console.log(`Por aplicar: ${pending.map((entry) => entry.tag).join(", ")}`);

  const linkNumRef = pending.find(
    (entry) => entry.tag === "0013_payment_link_num_ref",
  );
  if (linkNumRef) {
    const [column] = await sql`
      select 1 as ok
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'payment_links'
        and column_name = 'num_ref'
    `;
    if (column) {
      const query = readFileSync(
        `drizzle/${linkNumRef.tag}.sql`,
        "utf8",
      );
      const hash = createHash("sha256").update(query).digest("hex");
      await sql`
        insert into drizzle.__drizzle_migrations (hash, created_at)
        values (${hash}, ${linkNumRef.when})
      `;
      console.log(
        "0013 ya estaba en la base con otra marca. Se anotó la marca del archivo y no se vuelve a crear num_ref.",
      );
    }
  }

  const db = drizzle(sql);
  await migrate(db, { migrationsFolder: "drizzle" });
  console.log("Migraciones aplicadas.");
} catch (error) {
  const cause = error?.cause ?? error;
  console.error("La migración falló.");
  console.error(cause?.message ?? error?.message ?? error);
  if (cause?.code) console.error(`code: ${cause.code}`);
  if (cause?.detail) console.error(`detail: ${cause.detail}`);
  if (cause?.hint) console.error(`hint: ${cause.hint}`);
  process.exit(1);
} finally {
  await sql.end({ timeout: 5 });
}
