import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import app from './app.js';
import pool from './config/db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const port = process.env.PORT || process.env.port || 5000;
const startServer = async () => { //verify DB Connecton, apply schema migrations and start the http server
    try{
        await pool.query('select 1');
        console.log('connected to db');
        const schemaPath = path.resolve(__dirname, '../database/schema.sql');
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');
        await pool.query(schemaSql);
        console.log('database schema initialized');

        const adminEmail = (process.env.ADMIN_EMAIL || 'admin@notespace.app').trim().toLowerCase();
        const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@1234';
        const existingAdmin = await pool.query('SELECT id, role FROM users WHERE email = $1', [adminEmail]);
        if (existingAdmin.rows.length === 0) {
            const hashedAdminPwd = await bcrypt.hash(adminPassword, 10);
            await pool.query(
                `INSERT INTO users (name, email, password, role, auth_provider) VALUES ($1, $2, $3, 'admin', 'local')`,
                ['NoteSpace Admin', adminEmail, hashedAdminPwd]
            );
            console.log(`default admin ready (${adminEmail})`);
        } else if (existingAdmin.rows[0].role !== 'admin') {
            await pool.query("UPDATE users SET role = 'admin' WHERE id = $1", [existingAdmin.rows[0].id]);
        }

        app.listen(port, () =>{
            console.log(`server is running at http://localhost:${port}`);
        });
    }
    catch(err){
        console.error('database conn failed: ', err.message);
        process.exit(1);
    }
};

startServer();