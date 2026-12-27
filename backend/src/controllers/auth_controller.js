import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'notespace-f019c'; // 


async function verifyFirebaseIdToken(idToken) {
    const parts = String(idToken || '').split('.');
    if (parts.length !== 3) {
        throw new Error('Invalid Firebase token format');
    }

    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));

    if (!header.kid || header.alg !== 'RS256') {
        throw new Error('Invalid Firebase token header');
    }

    const certsRes = await fetch(
        'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
    );
    if (!certsRes.ok) {
        throw new Error('Unable to fetch Google public keys');
    }
    const certs = await certsRes.json();
    const cert = certs[header.kid];
    if (!cert) {
        throw new Error('Invalid Firebase token key id');
    }

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    const isValid = verifier.verify(cert, Buffer.from(parts[2], 'base64url'));
    if (!isValid) {
        throw new Error('Invalid Firebase token signature');
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (
        payload.aud !== FIREBASE_PROJECT_ID ||
        payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}` ||
        !payload.sub ||
        payload.exp <= nowSec
    ) {
        throw new Error('Expired or invalid Firebase token claims');
    }

    return payload;
}

const Password_regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@!#$%&*?])[A-Za-z\d!@#$%&*?]{8,}$/; /*used the regex format for strong password that uses 1 captial letter, 
1 small letter, 1 digit, 1 special symbol*/

//uses the jwt for token based login which uses the secured login and the for every 7dats the token will be expired
const generateToken = (user) => 
    jwt.sign({
        id: user.id,
        email: user.email,
        role: user.role || 'user',
    }, process.env.jwt_secret_key, {expiresIn: '7d',});
export const register = async (req, res, next) =>{ // uses the normal register for not having google account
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

        const existing = await pool.query('select id from users where email = $1', [email.trim().toLowerCase(),]); // it checks whether the user is already in db or not
        if (existing.rows.length > 0){
            return res.status(409).json({
                message: 'Email already exists please sign in'
            });
        }

        const hashed = await bcrypt.hash(password, 10); //it hashes the password that means it will encrypt the normal password and stores in db as hashed password
        const result = await pool.query(
            `insert into users (name, email, password) values ($1, $2, $3) 
            returning id, name, email, role, (note_lock_password is not null) as has_lock_password, default_note_style, hide_completed_todos, created_at`, // parametarized queires
            [name.trim(), email.trim().toLowerCase(), hashed]
        );
        
        const user = result.rows[0];
        res.status(201).json({user, token: generateToken(user)});

    }
    catch(err){
        next(err);
    }
};

//login

export const login = async (req, res, next) => {
    try{
        const{email, password, loginType} = req.body;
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
        if (loginType === 'admin' && user.role !== 'admin') {
            return res.status(403).json({
                message: 'Access denied. Admin account required.'
            });
        }
        const {password: _, note_lock_password, ...safeUser} = user;
        safeUser.role = user.role || 'user';
        safeUser.has_lock_password = Boolean(note_lock_password);
        safeUser.has_password = user.auth_provider !== 'google';

        res.json({user: safeUser, token: generateToken(user)});
    }
    catch(err){
        next(err);
    }
};

//registering or loging in with the google
export const googleAuth = async (req, res, next) => {
    try {
        const { idToken } = req.body;
        if (!idToken) {
            return res.status(400).json({ message: 'Firebase ID token is required' });
        }

        const decoded = await verifyFirebaseIdToken(idToken);
        const email = String(decoded.email || '').trim().toLowerCase();
        if (!email) {
            return res.status(400).json({ message: 'Google account email not available' });
        }

        const displayName = String(decoded.name || email.split('@')[0] || 'User').trim();
        const avatar = String(decoded.picture || '');

        const existingRes = await pool.query('select * from users where email = $1', [email]);
        let user = existingRes.rows[0];

        if (!user) {
            const randomSecret = crypto.randomBytes(32).toString('hex');
            const hashed = await bcrypt.hash(randomSecret, 10);
            const inserted = await pool.query(
                `insert into users (name, email, password, avatar, auth_provider) values ($1, $2, $3, $4, 'google')
                returning id, name, email, avatar, role, auth_provider, (auth_provider != 'google') as has_password, (note_lock_password is not null) as has_lock_password, default_note_style, hide_completed_todos, created_at`,
                [displayName, email, hashed, avatar]
            );
            user = inserted.rows[0];
        } else {
            if (!user.avatar && avatar) {
                await pool.query('update users set avatar = $1 where id = $2', [avatar, user.id]);
                user.avatar = avatar;
            }
            const { password: _, note_lock_password, ...safeUser } = user;
            safeUser.role = user.role || 'user';
            safeUser.has_lock_password = Boolean(note_lock_password);
            safeUser.has_password = user.auth_provider !== 'google';
            user = safeUser;
        }

        res.json({ user, token: generateToken(user) });
    } catch (err) {
        if (err.message?.includes('Firebase token')) {
            return res.status(401).json({ message: err.message });
        }
        next(err);
    }
};

export const getMe = async (req, res, next) => { //fetching user data 
  try {
    const userRes = await pool.query(
      "select id, name, email, avatar, role, auth_provider, (auth_provider is null or auth_provider != 'google') as has_password, (note_lock_password is not null) as has_lock_password, default_note_style, hide_completed_todos, created_at from users where id = $1",
      [req.user.id]
    );
    const notesCountRes = await pool.query(
      'select count(*)::int as count from notes where user_id = $1 and is_deleted = false',
      [req.user.id]
    );
    const todosCountRes = await pool.query(
      'select count(*)::int as count from todos where user_id = $1 and is_deleted = false',
      [req.user.id]
    );
    res.json({
      user: userRes.rows[0],
      records: {
        notesCount: notesCountRes.rows[0].count,
        todosCount: todosCountRes.rows[0].count,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updateProfile = async (req, res, next) => { // updating the user data 
  try {
    const { name, fullName, email, avatar } = req.body;
    const finalName = (fullName || name || '').trim();
    const cleanEmail = email.trim().toLowerCase();

    const duplicate = await pool.query(
      'SELECT id FROM users WHERE email = $1 AND id != $2',
      [cleanEmail, req.user.id]
    );
    if (duplicate.rows.length > 0) {
      return res.status(400).json({ message: 'Another account is already using this email address.' });
    }

    const result = await pool.query(
      `UPDATE users 
       SET name = $1, email = $2, avatar = COALESCE($3, avatar)
       WHERE id = $4
       RETURNING id, name, email, avatar, created_at`,
      [finalName, cleanEmail, avatar, req.user.id]
    );

    const u = result.rows[0];
    res.json({
      user: {
        id: u.id,
        fullName: u.name,
        email: u.email,
        avatar: u.avatar || '',
        createdAt: u.created_at,
      },
    });
  } catch (err) {
    next(err);
  }
};

//updating the settings in the profile
export const updateSettings = async (req, res, next) => { 
  try {
    const { default_note_style, hide_completed_todos } = req.body;
    const current = await pool.query('select * from users where id = $1', [req.user.id]);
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


// changing password in profile which helps to secure the password
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userRes = await pool.query('SELECT password, auth_provider FROM users WHERE id = $1', [
      req.user.id,
    ]);
    if (userRes.rows.length === 0) {
      return res.status(404).json({ message: 'Account not found' });
    }

    const isGoogleWithoutPassword = userRes.rows[0].auth_provider === 'google';
    if (!isGoogleWithoutPassword) {
      const valid = await bcrypt.compare(currentPassword || '', userRes.rows[0].password);
      if (!valid) {
        return res.status(400).json({ message: 'Current password is incorrect.' });
      }
    }
    if (!Password_regex.test(newPassword)) {
      return res.status(400).json({
        message: 'Password must be at least 8 char with 1 upper case, 1 lowercase, 1 number and 1 special char',
      });
    }

    const nextHash = await bcrypt.hash(newPassword, 10);
    await pool.query("UPDATE users SET password = $1, auth_provider = 'local' WHERE id = $2", [
      nextHash,
      req.user.id,
    ]);

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
};

// verifies the password from the db 
export const verifyPassword = async (req, res, next) => {
  try {
    const { password } = req.body;
    const userRes = await pool.query('SELECT password FROM users WHERE id = $1', [
      req.user.id,
    ]);
    if (userRes.rows.length === 0) {
      return res.status(404).json({ valid: false });
    }

    const valid = await bcrypt.compare(password, userRes.rows[0].password);
    res.json({ valid });
  } catch (err) {
    next(err);
  }
};

// this function used to set password to lock the notebook 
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

// this function used to verify th lock notebook password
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
