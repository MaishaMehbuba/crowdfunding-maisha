import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD ?? "",
  database: process.env.DB_NAME || "crowdfunding",
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 10,
  queueLimit: 0,
  decimalNumbers: true,
  timezone: "Z",
});

export const connectDB = async () => {
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    console.log("MySQL connected");
  } catch (err) {
    console.error("MySQL connection error:", err.message);
    process.exit(1);
  }
};

export const query = async (sql, params = [], conn = null) => {
  const executor = conn || pool;
  const safeParams = Array.isArray(params) ? params.map((p) => (p === undefined ? null : p)) : params;
  const [rows] = await executor.query(sql, safeParams);
  return rows;
};

export const withTransaction = async (fn) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    try {
      await conn.rollback();
    } catch (rollbackErr) {
      console.error("Rollback error:", rollbackErr.message);
    }
    throw err;
  } finally {
    conn.release();
  }
};

export const closeDB = async () => {
  await pool.end();
};

export default pool;
