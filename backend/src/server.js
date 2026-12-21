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
