import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import pool from '../config/db.js';

const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'notespace-f019c';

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
        safeUser.has_password = user.auth_provider !== 'google';

        res.json({user: safeUser, token: generateToken(user)});
    }
    catch(err){
        next(err);
    }
};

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
                returning id, name, email, avatar, auth_provider, (auth_provider != 'google') as has_password, (note_lock_password is not null) as has_lock_password, default_note_style, hide_completed_todos, created_at`,
                [displayName, email, hashed, avatar]
            );
            user = inserted.rows[0];
        } else {
            if (!user.avatar && avatar) {
                await pool.query('update users set avatar = $1 where id = $2', [avatar, user.id]);
                user.avatar = avatar;
            }
            const { password: _, note_lock_password, ...safeUser } = user;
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

export const getMe = async (req, res, next) => {
  try {
    const userRes = await pool.query(
      "select id, name, email, avatar, auth_provider, (auth_provider is null or auth_provider != 'google') as has_password, (note_lock_password is not null) as has_lock_password, default_note_style, hide_completed_todos, created_at from users where id = $1",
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

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) {
      return res.status(400).json({ message: 'Email address is required.' });
    }

    const existing = await pool.query('SELECT id, name FROM users WHERE email = $1', [cleanEmail]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ message: 'No registered account found for that email.' });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await pool.query(
      'UPDATE users SET reset_otp = $1, reset_otp_expires = $2 WHERE id = $3',
      [otpHash, expiresAt, existing.rows[0].id]
    );

    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    if (!smtpUser || !smtpPass) {
      return res.status(500).json({
        message: 'Email service is not configured on the server (missing SMTP_USER / SMTP_PASS).',
      });
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: `"NoteSpace" <${smtpUser}>`,
      to: cleanEmail,
      subject: 'NoteSpace Password Reset Code',
      text: `Hi ${existing.rows[0].name || 'there'},\n\nYour 6-digit password reset code is: ${otp}\n\nThis code will expire in 10 minutes.\n\nIf you did not request this, please ignore this email.`,
      html: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
          <h2 style="margin: 0 0 12px; color: #15803d;">NoteSpace Password Reset</h2>
          <p style="color: #374151; font-size: 14px;">Hi ${existing.rows[0].name || 'there'},</p>
          <p style="color: #374151; font-size: 14px;">Use the 6-digit verification code below to reset your password:</p>
          <div style="margin: 20px 0; padding: 14px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; text-align: center; font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #15803d;">
            ${otp}
          </div>
          <p style="color: #6b7280; font-size: 12px;">This code expires in 10 minutes. If you didn't request this, you can safely ignore this email.</p>
        </div>
      `,
    });

    res.json({ message: '6-digit verification code sent to your email.' });
  } catch (err) {
    next(err);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { email, otp, newPassword } = req.body;
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanOtp = String(otp || '').trim();

    if (!cleanEmail || !cleanOtp || !newPassword) {
      return res.status(400).json({ message: 'Email, 6-digit code, and new password are required.' });
    }
    if (!/^\d{6}$/.test(cleanOtp)) {
      return res.status(400).json({ message: 'Please enter a valid 6-digit verification code.' });
    }
    if (!Password_regex.test(newPassword)) {
      return res.status(400).json({
        message: 'Password must be at least 8 char with 1 upper case, 1 lowercase, 1 number and 1 special char',
      });
    }

    const existing = await pool.query(
      'SELECT id, reset_otp, reset_otp_expires FROM users WHERE email = $1',
      [cleanEmail]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ message: 'No registered account found for that email.' });
    }

    const user = existing.rows[0];
    const otpHash = crypto.createHash('sha256').update(cleanOtp).digest('hex');
    if (
      !user.reset_otp ||
      user.reset_otp !== otpHash ||
      !user.reset_otp_expires ||
      new Date(user.reset_otp_expires).getTime() < Date.now()
    ) {
      return res.status(400).json({ message: 'Invalid or expired 6-digit code.' });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await pool.query(
      "UPDATE users SET password = $1, auth_provider = 'local', reset_otp = NULL, reset_otp_expires = NULL WHERE id = $2",
      [hashed, user.id]
    );

    res.json({ message: 'Password updated successfully! You can now sign in.' });
  } catch (err) {
    next(err);
  }
};

export const updateProfile = async (req, res, next) => {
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
