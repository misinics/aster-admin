CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'UNKNOWN');
CREATE TYPE "DeptType" AS ENUM ('REGION', 'DEPARTMENT');

ALTER TABLE "User" ADD COLUMN "personnelNo" TEXT;
ALTER TABLE "User" ADD COLUMN "idCard" TEXT;
ALTER TABLE "User" ADD COLUMN "gender" "Gender" NOT NULL DEFAULT 'UNKNOWN';
ALTER TABLE "User" ADD COLUMN "remark" TEXT;

WITH missing_users AS (
    SELECT "id", ROW_NUMBER() OVER (ORDER BY "createdAt", "id") AS row_number
    FROM "User"
    WHERE "phone" IS NULL OR BTRIM("phone") = ''
),
available_phones AS (
    SELECT candidate, ROW_NUMBER() OVER (ORDER BY candidate) AS row_number
    FROM (
        SELECT '199' || LPAD(value::TEXT, 8, '0') AS candidate
        FROM GENERATE_SERIES(1, 100000) AS value
    ) AS candidates
    WHERE NOT EXISTS (
        SELECT 1 FROM "User" WHERE "phone" = candidates.candidate
    )
)
UPDATE "User" AS users
SET "phone" = available_phones.candidate
FROM missing_users
JOIN available_phones USING (row_number)
WHERE users."id" = missing_users."id";

ALTER TABLE "User" ALTER COLUMN "phone" SET NOT NULL;

UPDATE "User"
SET "username" = "phone";

WITH numbered_users AS (
    SELECT "id", ROW_NUMBER() OVER (ORDER BY "createdAt", "id") AS row_number
    FROM "User"
)
UPDATE "User" AS users
SET "personnelNo" = LPAD((10000000 + numbered_users.row_number)::TEXT, 8, '0')
FROM numbered_users
WHERE users."id" = numbered_users."id";

ALTER TABLE "User" ALTER COLUMN "personnelNo" SET NOT NULL;
CREATE UNIQUE INDEX "User_personnelNo_key" ON "User"("personnelNo");

ALTER TABLE "Dept" ADD COLUMN "type" "DeptType" NOT NULL DEFAULT 'DEPARTMENT';

WITH root_depts AS (
    SELECT
        "id",
        "name",
        "sort",
        "enabled",
        CASE
            WHEN "id" = '00000000-0000-0000-0000-000000000001'
                THEN '00000000-0000-0000-0000-000000000100'
            ELSE MD5('region:' || "id")
        END AS region_id
    FROM "Dept"
    WHERE "parentId" IS NULL AND "deletedAt" IS NULL
)
INSERT INTO "Dept" (
    "id", "parentId", "name", "type", "sort", "enabled", "createdAt", "updatedAt", "deletedAt"
)
SELECT
    region_id,
    NULL,
    "name" || '区域',
    'REGION',
    "sort",
    "enabled",
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    NULL
FROM root_depts
ON CONFLICT ("id") DO NOTHING;

WITH root_depts AS (
    SELECT
        "id",
        CASE
            WHEN "id" = '00000000-0000-0000-0000-000000000001'
                THEN '00000000-0000-0000-0000-000000000100'
            ELSE MD5('region:' || "id")
        END AS region_id
    FROM "Dept"
    WHERE "parentId" IS NULL
      AND "deletedAt" IS NULL
      AND "type" = 'DEPARTMENT'
)
UPDATE "Dept" AS departments
SET "parentId" = root_depts.region_id
FROM root_depts
WHERE departments."id" = root_depts."id";
