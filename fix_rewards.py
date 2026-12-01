p = 'apps/api/src/database/schema/08-rewards.ts'
s = open(p).read()
s = s.replace(
    'import { pgTable, uuid, text, timestamp, numeric, integer, jsonb, index, uniqueIndex } from "drizzle-orm/pg-core";',
    'import { pgTable, uuid, text, timestamp, numeric, integer, jsonb, index, uniqueIndex } from "drizzle-orm/pg-core";\nimport { sql } from "drizzle-orm";')
# fix the whereSql line (it uses .whereSql in the file)
old = '.whereSql("source_event_id IS NOT NULL AND entry_type = \'earned\'")'
new = ".where(sql`source_event_id IS NOT NULL AND entry_type = 'earned'`)"
s = s.replace(old, new)
open(p, 'w').write(s)
print('done')
