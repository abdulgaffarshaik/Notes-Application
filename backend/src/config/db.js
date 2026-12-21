import pg from "pg";
import dotenv from "dotenv";
dotenv.config();
const {Pool} = pg;

const pool = new Pool({ //PostgreSQL connection pool
    user: process.env.db_user,
    host: process.env.db_host,
    database: process.env.db_name,
    password: process.env.db_password,
    port: Number(process.env.db_port) || 5432,
    ssl: process.env.db_host && process.env.db_host !== 'localhost' ? { rejectUnauthorized: false } : false,
});

export default pool;
