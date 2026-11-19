// Compatibility for the PostgreSQL constructs used by the portal. Keep values bound:
// this function only rewrites repository-owned SQL, never user input.
const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')"

export function tursoSql(sql) {
  return sql
    .replace(/\(now\(\) AT TIME ZONE 'Asia\/Kolkata'\)::date/gi, "date('now', '+330 minutes')")
    .replace(/to_char\((\w+\.\w+) AT TIME ZONE 'UTC', 'YYYY-MM-DD'\)/gi, 'date($1)')
    .replace(/to_char\(([\w.$]+), 'HH24:MI'\)/gi, 'substr($1, 1, 5)')
    .replace(/extract\(year FROM ([\w.$]+)\)::int/gi, "CAST(strftime('%Y', $1) AS INTEGER)")
    .replace(
      /substring\(project_number FROM '\[0-9\]\+\$'\)::int/gi,
      'CAST(substr(project_number, 10) AS INTEGER)',
    )
    .replace(
      /now\(\) \+ make_interval\(days => \$(\d+)\)/gi,
      (_, n) => `strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+' || $${n} || ' days')`,
    )
    .replace(
      /now\(\) ([+-]) interval '([\d]+ [\w]+)'/gi,
      (_, sign, interval) => `strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '${sign}${interval}')`,
    )
    .replace(/CURRENT_DATE ([+-]) (\d+)/gi, (_, sign, days) => `date('now', '${sign}${days} days')`)
    .replace(/today \+ \$(\d+)::int/gi, (_, n) => `date(today, '+' || $${n} || ' days')`)
    .replace(/concat_ws\(' ',([\s\S]*?)\) ILIKE ALL \(\$(\d+)\)/gi, (_, columns, n) => {
      const haystack = columns
        .split(',')
        .map((column) => `coalesce(${column.trim()}, '')`)
        .join(" || ' ' || ")
      return `NOT EXISTS (SELECT 1 FROM json_each($${n}) term WHERE (${haystack}) NOT LIKE term.value ESCAPE '\\')`
    })
    .replace(/= ANY\(\$(\d+)\)/gi, (_, n) => `IN (SELECT value FROM json_each($${n}))`)
    .replace(
      /SELECT \$(\d+), unnest\(\$(\d+)::text\[\]\)/gi,
      (_, first, second) => `SELECT $${first}, value FROM json_each($${second})`,
    )
    .replace(
      /ARRAY\(SELECT u.name ([\s\S]*?) ORDER BY u.name\)/g,
      "(SELECT coalesce(json_group_array(name), '[]') FROM (SELECT u.name $1 ORDER BY u.name))",
    )
    .replace(/::text\[\]/g, '')
    .replace(/::(?:text|float8|int|date|time|jsonb)\b/g, '')
    .replace(/\s+FOR UPDATE(?: OF \w+)?/gi, '')
    .replace(/\bILIKE\b/gi, 'LIKE')
    .replace(/\bjson_build_object\(/g, 'json_object(')
    .replace(/\bjson_agg\(/g, 'json_group_array(')
    .replace(/\bnow\(\)/gi, NOW)
    .replace(/\$(\d+)/g, '?$1')
}

const BOOLEAN_COLUMNS = new Set([
  'isActive',
  'stipendFunded',
  'stipend_funded',
  'isCoMentor',
  'proposalsOpen',
  'enrolmentOpen',
  'applicationsOpen',
  'open',
  'deadlinePassed',
  'live',
  'past',
  'far',
  'future',
  'lead',
  'registered',
  'mine',
  'allowed',
  'canRelease',
])
const JSON_COLUMNS = new Set([
  'details',
  'skills',
  'screeningQuestions',
  'screeningAnswers',
  'questions',
  'answers',
  'student',
  'applicant',
  'mentor',
  'project',
  'opening',
  'slot',
  'offer',
  'certificate',
  'submission',
  'coMentors',
  'students',
  'openings',
  'deliverables',
])

export function tursoRow(row) {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => {
      if (BOOLEAN_COLUMNS.has(key) && value !== null) return [key, Boolean(value)]
      if (JSON_COLUMNS.has(key) && typeof value === 'string') return [key, JSON.parse(value)]
      return [key, value]
    }),
  )
}

/** Split DDL/seed files without splitting semicolons or comment markers inside strings. */
export function sqlStatements(source) {
  const tokens = source.match(/'(?:''|[^'])*'|--[^\n]*|[^'-]+|[-']/g) ?? []
  const statements = []
  let current = ''
  for (const token of tokens) {
    if (token.startsWith('--')) continue
    if (token.startsWith("'")) {
      current += token
      continue
    }
    const parts = token.split(';')
    current += parts[0]
    for (const part of parts.slice(1)) {
      if (current.trim()) statements.push(current.trim())
      current = part
    }
  }
  if (current.trim()) statements.push(current.trim())
  return statements
}
