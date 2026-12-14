import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

const Password_regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@!#$%&*?])[A-Za-z\d!@#$%&*?]{8,}$/;
const generateToken = (user) => 
    jwt.sign({
        id: user.id,
        email: user.email
    }, process.env.jwt_secret_key, {expiresIn: '7d',});
export const register = async (req, res, next) =>{
    try{
        const {name, email, password} = req.body;
        if(!name || !email || !password){
            return res.status(400).json({
                message: 'Name, email, and password are required'
            });
        }
        if(!Password_regex.test(password)){
            return res.status(400).json({
                message: 'Password must be at least 8 char with 1 upper case, 1 lowercase, 1 number and 1 special char',
            });
        }

        const existing = await pool.query('select id from users where email = $1', [email.trim().toLowerCase(),]);
        if (existing.rows.length > 0){
            return res.status(409).json({
                message: 'Email already exists please sign in'
            });
        }

        const hashed = await bcrypt.hash(password, 10);
        const result = await pool.query(
            `insert into users (name, email, password) values ($1, $2, $3) 
            returning id, name, email, (note_lock_password is not null) as has_lock_password, default_note_style, hide_completed_todos, created_at`,
            [name.trim(), email.trim().toLowerCase(), hashed]
        );
        
        const user = result.rows[0];
        res.status(201).json({user, token: generateToken(user)});

    }
    catch(err){
        next(err);
    }
};

export const login = async (req, res, next) => {
    try{
        const{email, password} = req.body;
        if(!email || !password){
            return res.status(400).json({message: 'Email and password required'});
        }
        const result = await pool.query('select * from users where email = $1', [email.trim().toLowerCase()]);
        const user = result.rows[0];

        if(!user || !(await bcrypt.compare(password, user.password))){
            return res.status(401).json({
                message: 'invalid email or password'
            });
        }
        const {password: _, note_lock_password, ...safeUser} = user;
        safeUser.has_lock_password = Boolean(note_lock_password);

        res.json({user: safeUser, token: generateToken(user)});
    }
    catch(err){
        next(err);
    }
};

export const getMe = async(req, res, next)=>{
    try{
        const userRes = await pool.query(
            'select id, name, email, (note_lock_password is not null) as has_lock_password, default_note_style, hide_completed_todos, created_at from users where id = $1',[req.user.id]
        );
        const notesCountRes = await pool.query(
            'select count(*)::int as count from notes where user_id = $1 and is_deleted = false', [req.user.id]
        );
        const todosCountRes = await pool.query(
            'select count(*)::int as count from todos where user_id = $1 and is_deleted = false',[req.user.id]
        );
        res.json({
            user: userRes.rows[0],
            records: {
                notesCount: notesCountRes.rows[0].count,
                todosCount: todosCountRes.rows[0].count,
            },
        });
    }
    catch(err){
        next(err);
    }
};

export const updateSettings = async (req, res, next) => {
  try {
    const { default_note_style, hide_completed_todos } = req.body;
    const current = await pool.query('SELECT * FROM users WHERE id = $1', [req.user.id]);
    const user = current.rows[0];

    const updated = await pool.query(
      `update users set default_note_style = $1, hide_completed_todos = $2 where id = $3 returning id, name, email, default_note_style, hide_completed_todos`,
      [default_note_style ?? user.default_note_style, hide_completed_todos ?? user.hide_completed_todos, req.user.id,]
    );

    res.json({ user: updated.rows[0] });
  } 
  catch (err) {
    next(err);
  }
};

export const setLockPassword = async (req, res, next) => {
  try {
    const { lockPassword } = req.body;
    if (!lockPassword || lockPassword.length < 4) {
      return res.status(400).json({ message: 'Lock password must be at least 4 characters' });
    }

    const hashed = await bcrypt.hash(lockPassword, 10);
    await pool.query('update users set note_lock_password = $1 where id = $2', [
      hashed,
      req.user.id,
    ]);

    res.json({ message: 'Note lock password set successfully', has_lock_password: true });
  } catch (err) {
    next(err);
  }
};

export const verifyLockPassword = async (req, res, next) => {
  try {
    const { lockPassword } = req.body;
    const result = await pool.query('SELECT note_lock_password FROM users WHERE id = $1', [
      req.user.id,
    ]);
    const savedHash = result.rows[0]?.note_lock_password;

    if (!savedHash) {
      return res.status(400).json({ message: 'Lock password not set yet' });
    }

    const isMatch = await bcrypt.compare(lockPassword, savedHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Incorrect lock password' });
    }

    res.json({ verified: true });
  } catch (err) {
    next(err);
  }
};
