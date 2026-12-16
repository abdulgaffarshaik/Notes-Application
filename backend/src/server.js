import dotenv from 'dotenv';
import app from './app.js';
import pool from './config/db.js';

dotenv.config();

const port = process.env.PORT || process.env.port || 5000;
const startServer = async () => {
    try{
        await pool.query('select 1');
        console.log('connected to db');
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
