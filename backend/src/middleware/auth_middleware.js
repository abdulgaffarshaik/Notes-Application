import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

const protect = (req, res, next) => {
    try{
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')){
            return res.status(401).json({
                message: 'Not Authorized, token missing'
            });
        }
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.jwt_secret_key);
        req.user = decoded;
        next();
    }
    catch(err){
        return res.status(401).json({
            message: 'Invalid pr expired token'
        });
    }
};

export const requireAdmin = async (req, res, next) => {
    try {
        if (!req.user?.id) {
            return res.status(401).json({ message: 'Not authorized' });
        }
        const result = await pool.query('SELECT role FROM users WHERE id = $1', [req.user.id]);
        const dbRole = result.rows[0]?.role;
        if (dbRole !== 'admin') {
            return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
        }
        req.user.role = 'admin';
        next();
    } catch (err) {
        next(err);
    }
};

export default protect;