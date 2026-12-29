const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");
const { authContext } = require("./middleware/auth");

if (!process.env.SUPABASE_DB_URL) {
  throw new Error("Missing required environment variable: SUPABASE_DB_URL");
}

const pgPool = new Pool({
  connectionString: process.env.SUPABASE_DB_URL,
  ssl: {
    ca: fs.readFileSync(path.join(__dirname, "certs", "prod-ca-2021.crt"), "utf8"),
    rejectUnauthorized: true,
  },
  max: 10,
});

const query = async (sql, values = []) => {
  const context = authContext.getStore();
  const connection = await pgPool.connect();

  try {
    if (context) {
      await connection.query("BEGIN");
      await connection.query("SET LOCAL ROLE authenticated");
      await connection.query(
        "SELECT set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claims', $2, true)",
        [
          context.id,
          JSON.stringify({
            sub: context.id,
            role: "authenticated",
            email: context.email,
          }),
        ]
      );
    }

    const isInsert =
      /^\s*INSERT\b/i.test(sql) &&
      !/\bRETURNING\b/i.test(sql);
    const result = await connection.query(
      isInsert ? `${sql} RETURNING *` : sql,
      values
    );

    if (context) {
      await connection.query("COMMIT");
    }

    if (/^\s*SELECT\b/i.test(sql) || /\bRETURNING\b/i.test(sql)) {
      if (/^\s*INSERT\b/i.test(sql)) {
        return [
          {
            insertId: result.rows[0]?.id ?? null,
            affectedRows: result.rowCount,
          },
        ];
      }
      return [result.rows];
    }

    return [{ affectedRows: result.rowCount, insertId: null }];
  } catch (error) {
    if (context) {
      await connection.query("ROLLBACK");
    }
    throw error;
  } finally {
    connection.release();
  }
};

module.exports = {
  query,
  close: () => pgPool.end(),
};
