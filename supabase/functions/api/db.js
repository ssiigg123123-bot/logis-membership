// Postgres 데이터 계층: 기존 서버 코드가 쓰던 entities.X.filter/get/create/... 형식을
// 그대로 받아 SQL로 바꿔 실행합니다. 모든 값은 매개변수로 넘겨 SQL 주입을 막습니다.
import postgres from "npm:postgres@3.4.5";

const TABLES = {
  Partner: "partners",
  Revenue: "revenues",
  ReferralFee: "referral_fees",
  Notice: "notices",
  AppSetting: "app_settings",
  MemberAccount: "member_accounts",
  MemberSession: "member_sessions",
  BankAccountLog: "bank_account_logs",
  Package: "packages",
  PackageOrder: "package_orders",
  Withdrawal: "withdrawals",
};

let sqlClient = null;
export function getSql() {
  if (!sqlClient) {
    const url = Deno.env.get("SUPABASE_DB_URL");
    if (!url) throw new Error("SUPABASE_DB_URL is not set");
    sqlClient = postgres(url, { prepare: false, max: 4, idle_timeout: 20 });
  }
  return sqlClient;
}

// 테스트에서 다른 연결을 넣을 수 있게 합니다.
export function setSql(client) {
  sqlClient = client;
  columnCache.clear();
}

const columnCache = new Map();
async function columnsOf(table) {
  if (columnCache.has(table)) return columnCache.get(table);
  const rows = await getSql().unsafe(
    "select column_name from information_schema.columns where table_schema = 'public' and table_name = $1",
    [table],
  );
  const set = new Set(rows.map((row) => row.column_name));
  columnCache.set(table, set);
  return set;
}

const IDENT = /^[a-z_][a-z0-9_]*$/;
function col(name, columns) {
  if (!IDENT.test(name) || !columns.has(name)) throw new Error(`Unknown field: ${name}`);
  return `"${name}"`;
}

function toRow(row) {
  if (!row) return row;
  const out = {};
  for (const [key, value] of Object.entries(row)) out[key] = value instanceof Date ? value.toISOString() : value;
  return out;
}

function buildWhere(query, columns, params) {
  const parts = [];
  for (const [key, value] of Object.entries(query || {})) {
    if (key === "$or") {
      const ors = (value || []).map((sub) => buildWhere(sub, columns, params)).filter(Boolean);
      if (ors.length) parts.push(`(${ors.map((o) => `(${o})`).join(" or ")})`);
      continue;
    }
    if (key === "$and") {
      const ands = (value || []).map((sub) => buildWhere(sub, columns, params)).filter(Boolean);
      if (ands.length) parts.push(ands.map((a) => `(${a})`).join(" and "));
      continue;
    }
    const c = col(key, columns);
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      for (const [op, operand] of Object.entries(value)) {
        params.push(operand);
        const p = `$${params.length}`;
        if (op === "$regex") parts.push(`${c}::text ~ ${p}`);
        else if (op === "$gte") parts.push(`${c} >= ${p}`);
        else if (op === "$lte") parts.push(`${c} <= ${p}`);
        else if (op === "$gt") parts.push(`${c} > ${p}`);
        else if (op === "$lt") parts.push(`${c} < ${p}`);
        else if (op === "$ne") parts.push(`${c} is distinct from ${p}`);
        else if (op === "$in") parts.push(`${c} = any(${p})`);
        else throw new Error(`Unsupported operator: ${op}`);
      }
    } else {
      params.push(value);
      parts.push(`${c} = $${params.length}`);
    }
  }
  return parts.join(" and ");
}

function normalizeOptions(options, limitArg) {
  if (typeof options === "string") return { sort: options, limit: limitArg };
  return options || {};
}

function orderBy(sort, columns) {
  if (!sort) return "";
  const desc = sort.startsWith("-");
  return ` order by ${col(desc ? sort.slice(1) : sort, columns)} ${desc ? "desc" : "asc"}, "id" ${desc ? "desc" : "asc"}`;
}

function translateError(error, table) {
  if (error?.code === "23505") {
    const message = table === "member_accounts" ? "이미 사용 중인 아이디입니다." : "이미 사용 중인 값입니다.";
    return Object.assign(new Error(message), { code: "DUPLICATE", cause: error });
  }
  return error;
}

function entity(name) {
  const table = TABLES[name];
  const sql = () => getSql();

  async function filter(query = {}, options, limitArg) {
    const columns = await columnsOf(table);
    const opts = normalizeOptions(options, limitArg);
    const params = [];
    const where = buildWhere(query, columns, params);
    const limit = Math.min(Math.max(Number(opts.limit) || 1000, 1), 5000);
    const skip = Math.max(Number(opts.skip) || 0, 0);
    const text = `select * from "${table}"${where ? ` where ${where}` : ""}${orderBy(opts.sort, columns)} limit ${limit} offset ${skip}`;
    const rows = await sql().unsafe(text, params);
    return rows.map(toRow);
  }

  return {
    filter,
    list: (options, limitArg) => filter({}, options, limitArg),
    async get(id) {
      const rows = await sql().unsafe(`select * from "${table}" where "id" = $1`, [String(id)]);
      if (!rows[0]) throw Object.assign(new Error("대상을 찾을 수 없습니다."), { status: 404 });
      return toRow(rows[0]);
    },
    async create(data) {
      const columns = await columnsOf(table);
      const keys = Object.keys(data).filter((key) => columns.has(key) && !["id", "created_date", "updated_date"].includes(key));
      const params = keys.map((key) => data[key]);
      const text = keys.length
        ? `insert into "${table}" (${keys.map((k) => col(k, columns)).join(", ")}) values (${keys.map((_, i) => `$${i + 1}`).join(", ")}) returning *`
        : `insert into "${table}" default values returning *`;
      try {
        const rows = await sql().unsafe(text, params);
        return toRow(rows[0]);
      } catch (error) {
        throw translateError(error, table);
      }
    },
    async bulkCreate(items) {
      const out = [];
      for (const item of items) out.push(await this.create(item));
      return out;
    },
    async update(id, patch) {
      const columns = await columnsOf(table);
      const keys = Object.keys(patch).filter((key) => columns.has(key) && !["id", "created_date", "updated_date"].includes(key));
      const params = keys.map((key) => patch[key]);
      params.push(String(id));
      const sets = keys.map((k, i) => `${col(k, columns)} = $${i + 1}`);
      sets.push(`"updated_date" = now()`);
      try {
        const rows = await sql().unsafe(`update "${table}" set ${sets.join(", ")} where "id" = $${params.length} returning *`, params);
        if (!rows[0]) throw Object.assign(new Error("대상을 찾을 수 없습니다."), { status: 404 });
        return toRow(rows[0]);
      } catch (error) {
        throw translateError(error, table);
      }
    },
    async bulkUpdate(items) {
      const out = [];
      for (const { id, ...patch } of items) out.push(await this.update(id, patch));
      return out;
    },
    async delete(id) {
      await sql().unsafe(`delete from "${table}" where "id" = $1`, [String(id)]);
      return { success: true };
    },
    async deleteMany(query) {
      const columns = await columnsOf(table);
      const params = [];
      const where = buildWhere(query, columns, params);
      if (!where) throw new Error("deleteMany requires a filter");
      await sql().unsafe(`delete from "${table}" where ${where}`, params);
      return { success: true };
    },
    async count(query = {}) {
      const columns = await columnsOf(table);
      const params = [];
      const where = buildWhere(query, columns, params);
      const rows = await sql().unsafe(`select count(*)::int as n from "${table}"${where ? ` where ${where}` : ""}`, params);
      return rows[0].n;
    },
    async aggregate({ query = {}, sum = [], groupBy } = {}) {
      const columns = await columnsOf(table);
      const params = [];
      const where = buildWhere(query, columns, params);
      const whereText = where ? ` where ${where}` : "";
      if (groupBy) {
        const g = col(groupBy, columns);
        const rows = await sql().unsafe(`select ${g} as "${groupBy}", count(*)::int as count from "${table}"${whereText} group by ${g}`, params);
        return { rows };
      }
      const selects = sum.map((field) => `coalesce(sum(${col(field, columns)}), 0)::float8 as "sum_${field}"`);
      const rows = await sql().unsafe(`select ${selects.join(", ") || "count(*)::int as count"} from "${table}"${whereText}`, params);
      return { rows };
    },
  };
}

// 기존 코드의 svcClient.entities.X 형식
export const serviceClient = {
  entities: new Proxy(
    {},
    {
      get(_, name) {
        if (name === "User") return { filter: async () => [] }; // 관리자는 member_accounts.role 로 관리합니다.
        if (!TABLES[name]) throw new Error(`Unknown entity: ${String(name)}`);
        return entity(name);
      },
    },
  ),
};
