import { QueryTypes, Transaction } from 'sequelize';
import { sequelize, Salon } from '../models';
import { env } from '../config/env';

interface TableColumnRow {
  column_name: string;
}

interface TableExistsRow {
  table_name: string;
}

interface CountRow {
  count: string | number;
}

async function columnExists(tableName: string, columnName: string): Promise<boolean> {
  if (env.DB_DIALECT === 'postgres') {
    const rows = await sequelize.query<TableColumnRow>(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = :tableName AND column_name = :columnName`,
      {
        replacements: { tableName, columnName },
        type: QueryTypes.SELECT,
      }
    );
    return rows.length > 0;
  }

  const rows = await sequelize.query<TableColumnRow>(
    `SELECT COLUMN_NAME AS column_name
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :tableName AND COLUMN_NAME = :columnName`,
    {
      replacements: { tableName, columnName },
      type: QueryTypes.SELECT,
    }
  );
  return rows.length > 0;
}

async function tableExists(tableName: string): Promise<boolean> {
  if (env.DB_DIALECT === 'postgres') {
    const rows = await sequelize.query<TableExistsRow>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = :tableName`,
      {
        replacements: { tableName },
        type: QueryTypes.SELECT,
      }
    );
    return rows.length > 0;
  }

  const rows = await sequelize.query<TableExistsRow>(
    `SELECT TABLE_NAME AS table_name
     FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :tableName`,
    {
      replacements: { tableName },
      type: QueryTypes.SELECT,
    }
  );
  return rows.length > 0;
}

async function ensurePostgresEnumValue(): Promise<void> {
  if (env.DB_DIALECT !== 'postgres') return;

  const existing = await sequelize.query<{ enumlabel: string }>(
    `SELECT e.enumlabel
     FROM pg_type t
     JOIN pg_enum e ON t.oid = e.enumtypid
     JOIN pg_namespace n ON n.oid = t.typnamespace
     WHERE n.nspname = 'public' AND t.typname = 'enum_admins_role'`,
    { type: QueryTypes.SELECT }
  );

  if (existing.length > 0 && !existing.some((row) => row.enumlabel === 'salon_admin')) {
    await sequelize.query(`ALTER TYPE "enum_admins_role" ADD VALUE IF NOT EXISTS 'salon_admin'`);
  }
}

async function addSalonIdColumnIfMissing(
  tableName: string,
  withForeignKey: boolean = true
): Promise<void> {
  if (!(await tableExists(tableName))) return;

  if (!(await columnExists(tableName, 'salon_id'))) {
    if (env.DB_DIALECT === 'postgres') {
      const fkClause = withForeignKey
        ? `REFERENCES "salons"("id") ON UPDATE CASCADE ON DELETE SET NULL`
        : '';
      await sequelize.query(
        `ALTER TABLE "${tableName}" ADD COLUMN IF NOT EXISTS "salon_id" INTEGER ${fkClause}`
      );
    } else {
      await sequelize.query(
        `ALTER TABLE \`${tableName}\` ADD COLUMN \`salon_id\` INT NULL`
      );
    }
  }

  if (env.DB_DIALECT === 'postgres') {
    await sequelize.query(
      `CREATE INDEX IF NOT EXISTS "idx_${tableName}_salon_id" ON "${tableName}" ("salon_id")`
    );
  }
}

async function ensureCompositeIndexes(): Promise<void> {
  if (env.DB_DIALECT !== 'postgres') return;

  const indexStatements: Array<{ table: string; sql: string }> = [
    {
      table: 'staffs',
      sql: `CREATE INDEX IF NOT EXISTS "idx_staff_salon_active" ON "staffs" ("salon_id", "is_active")`,
    },
    {
      table: 'services',
      sql: `CREATE INDEX IF NOT EXISTS "idx_services_salon_active" ON "services" ("salon_id", "is_active")`,
    },
    {
      table: 'bookings',
      sql: `CREATE INDEX IF NOT EXISTS "idx_bookings_salon_date_status" ON "bookings" ("salon_id", "booking_date", "status")`,
    },
    {
      table: 'wishlists',
      sql: `CREATE INDEX IF NOT EXISTS "idx_wishlists_customer_salon" ON "wishlists" ("customer_id", "salon_id")`,
    },
    {
      table: 'refresh_tokens',
      sql: `CREATE INDEX IF NOT EXISTS "idx_refresh_tokens_salon_id" ON "refresh_tokens" ("salon_id")`,
    },
  ];

  for (const item of indexStatements) {
    if (await tableExists(item.table)) {
      await sequelize.query(item.sql);
    }
  }
}

async function getOrCreateDefaultSalon(transaction: Transaction): Promise<number> {
  const existingSalon = await Salon.findOne({
    order: [['id', 'ASC']],
    transaction,
  });

  if (existingSalon) {
    return existingSalon.id;
  }

  const created = await Salon.create(
    {
      salon_name: 'SK Default Salon',
      salon_slug: 'sk-default-salon',
      owner_name: 'Platform Owner',
      email: 'default-salon@sksalon.local',
      phone: '0000000000',
      address: 'Primary Branch',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411001',
      status: 'approved',
      is_active: true,
      subscription_plan: 'free_trial',
      subscription_status: 'trialing',
    },
    { transaction }
  );

  return created.id;
}

async function countNullSalonRows(tableName: string, extraWhere = ''): Promise<number> {
  if (!(await tableExists(tableName))) return 0;
  const rows = await sequelize.query<CountRow>(
    `SELECT COUNT(*) AS count FROM "${tableName}" WHERE "salon_id" IS NULL ${extraWhere}`,
    { type: QueryTypes.SELECT }
  );
  return Number(rows[0]?.count || 0);
}

/**
 * Safely migrates an existing single-salon schema into a multi-salon schema
 * without dropping tables or losing existing customer/booking records.
 */
export async function runMultiSalonMigration(): Promise<void> {
  // 1. Extend existing admin role enum before model sync
  await ensurePostgresEnumValue();

  // 2. Ensure salons table exists first so FK references succeed
  await Salon.sync({ alter: false });

  // 3. Add nullable salon_id column safely to any pre-existing tables
  await addSalonIdColumnIfMissing('admins', true);
  await addSalonIdColumnIfMissing('customers', true);
  await addSalonIdColumnIfMissing('staffs', true);
  await addSalonIdColumnIfMissing('services', true);
  await addSalonIdColumnIfMissing('bookings', true);
  await addSalonIdColumnIfMissing('wishlists', true);
  await addSalonIdColumnIfMissing('refresh_tokens', false);

  // 4. Backfill any legacy single-salon records so existing data remains intact
  if (env.DB_DIALECT === 'postgres') {
    const legacyCounts = await Promise.all([
      countNullSalonRows('staffs'),
      countNullSalonRows('services'),
      countNullSalonRows('bookings'),
      countNullSalonRows('wishlists'),
      countNullSalonRows('admins', `AND "role" <> 'super_admin'`),
    ]);

    const hasLegacyRows = legacyCounts.some((c) => c > 0);
    if (hasLegacyRows) {
      await sequelize.transaction(async (t) => {
        const defaultSalonId = await getOrCreateDefaultSalon(t);

        await sequelize.query(
          `UPDATE "staffs" SET "salon_id" = :salonId WHERE "salon_id" IS NULL`,
          { replacements: { salonId: defaultSalonId }, transaction: t }
        );
        await sequelize.query(
          `UPDATE "services" SET "salon_id" = :salonId WHERE "salon_id" IS NULL`,
          { replacements: { salonId: defaultSalonId }, transaction: t }
        );
        await sequelize.query(
          `UPDATE "bookings" b
           SET "salon_id" = COALESCE(
             (SELECT s."salon_id" FROM "services" s WHERE s."id" = b."service_id"),
             :salonId
           )
           WHERE b."salon_id" IS NULL`,
          { replacements: { salonId: defaultSalonId }, transaction: t }
        );
        await sequelize.query(
          `UPDATE "wishlists" w
           SET "salon_id" = COALESCE(
             (SELECT s."salon_id" FROM "services" s WHERE s."id" = w."service_id"),
             :salonId
           )
           WHERE w."salon_id" IS NULL`,
          { replacements: { salonId: defaultSalonId }, transaction: t }
        );
        await sequelize.query(
          `UPDATE "admins" SET "salon_id" = :salonId WHERE "salon_id" IS NULL AND "role" <> 'super_admin'`,
          { replacements: { salonId: defaultSalonId }, transaction: t }
        );
      });
    }

    // 5. Enforce NOT NULL on strictly salon-scoped tables once backfilled
    for (const requiredTable of ['staffs', 'services', 'bookings', 'wishlists']) {
      if (await tableExists(requiredTable)) {
        const remainingNulls = await countNullSalonRows(requiredTable);
        if (remainingNulls === 0) {
          await sequelize.query(
            `ALTER TABLE "${requiredTable}" ALTER COLUMN "salon_id" SET NOT NULL`
          );
        }
      }
    }

    // 6. Ensure composite multi-tenant indexes exist on pre-existing tables
    await ensureCompositeIndexes();
  }
}
