import { readFileSync } from "node:fs";
import { afterAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { createTestDb, withRollback } from "@/adapters/db/testing";

const { db, close } = createTestDb();
afterAll(close);

describe("migración de slugs", () => {
  it("indexa las búsquedas durante el backfill y conserva solo el índice único final", () =>
    withRollback(db, async (tx) => {
      // Reproduce la migración en un esquema aislado y revierte todo al terminar.
      await tx.execute(sql.raw("CREATE SCHEMA slug_migration_test"));
      await tx.execute(
        sql.raw("SET LOCAL search_path = slug_migration_test, public"),
      );
      await tx.execute(
        sql.raw(`CREATE TABLE merchants (
        id integer PRIMARY KEY,
        name text NOT NULL,
        created_at timestamptz NOT NULL
      )`),
      );
      await tx.execute(
        sql.raw(`INSERT INTO merchants (id, name, created_at)
        SELECT n, CASE WHEN n <= 3 THEN 'Café Central' ELSE 'Negocio ' || n END,
               '2020-01-01'::timestamptz + n * interval '1 second'
        FROM generate_series(1, 1000) AS n`),
      );

      const migration = readFileSync("drizzle/0035_deep_wendigo.sql", "utf8")
        .replaceAll("public.", "slug_migration_test.")
        .split("--> statement-breakpoint");
      for (const statement of migration) {
        if (statement.includes("FOR merchant IN SELECT")) {
          await tx.execute(sql.raw("SET LOCAL enable_seqscan = off"));
          const plan = await tx.execute<{ "QUERY PLAN": string }>(
            sql.raw(
              "EXPLAIN SELECT 1 FROM merchants WHERE public_slug = 'cafe-central'",
            ),
          );
          expect(plan.map((row) => row["QUERY PLAN"]).join(" ")).toContain(
            "merchants_public_slug_backfill_idx",
          );
          await tx.execute(sql.raw("SET LOCAL enable_seqscan = on"));
        }
        if (statement.trim()) await tx.execute(sql.raw(statement));
      }
      const assigned = await tx.execute<{ id: number; public_slug: string }>(
        sql.raw(
          "SELECT id, public_slug FROM merchants WHERE id <= 3 ORDER BY id",
        ),
      );
      expect(assigned.map((row) => row.public_slug)).toEqual([
        "cafe-central",
        "cafe-central-2",
        "cafe-central-3",
      ]);
      const [counts] = await tx.execute<{
        total: number;
        unique_count: number;
      }>(
        sql.raw(
          "SELECT count(*)::int AS total, count(DISTINCT public_slug)::int AS unique_count FROM merchants",
        ),
      );
      expect(counts).toMatchObject({ total: 1000, unique_count: 1000 });
      const indexes = await tx.execute<{ indexname: string }>(
        sql.raw(
          "SELECT indexname FROM pg_indexes WHERE schemaname = 'slug_migration_test' AND tablename = 'merchants'",
        ),
      );
      expect(indexes.map((row) => row.indexname)).toContain(
        "merchants_public_slug_key",
      );
      expect(indexes.map((row) => row.indexname)).not.toContain(
        "merchants_public_slug_backfill_idx",
      );
    }));
});
