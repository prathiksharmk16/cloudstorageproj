import pkg from "pg";
const { Pool } = pkg;

export const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: process.env.DB_NAME,
  password: "postgres",   // ✅ HARD STRING
  port: 5432,
});

pool.query("select 1")
  .then(() => console.log("✅ Database connected"))
  .catch(err => {
    console.error("❌ Database connection failed");
    console.error(err);
    process.exit(1);
  });
