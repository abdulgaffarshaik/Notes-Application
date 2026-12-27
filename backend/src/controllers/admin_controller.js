import pool from '../config/db.js';

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// Returns admin overview stats and registered users with note/todo counts
export const getAdminOverview = async (req, res, next) => {
  try {
    const usersRes = await pool.query(`
      SELECT
        u.id,
        u.name,
        u.email,
        COALESCE(u.role, 'user') AS role,
        COALESCE(u.auth_provider, 'local') AS auth_provider,
        u.created_at,
        COUNT(DISTINCT n.id) FILTER (WHERE n.is_deleted = false)::int AS notes_count,
        COUNT(DISTINCT n.id) FILTER (WHERE n.is_deleted = true)::int AS deleted_notes_count,
        COUNT(DISTINCT t.id) FILTER (WHERE t.is_deleted = false)::int AS todos_count
      FROM users u
      LEFT JOIN notes n ON n.user_id = u.id
      LEFT JOIN todos t ON t.user_id = u.id
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `);

    const users = usersRes.rows;
    const stats = {
      totalUsers: users.filter((u) => u.role !== 'admin').length,
      totalAdmins: users.filter((u) => u.role === 'admin').length,
      totalNotes: users.reduce((sum, u) => sum + (u.notes_count || 0), 0),
      totalTodos: users.reduce((sum, u) => sum + (u.todos_count || 0), 0),
    };

    res.json({ stats, users });
  } catch (err) {
    next(err);
  }
};

// Returns only file names (titles) and metadata for a user — note contents are never exposed
export const getUserFiles = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const userRes = await pool.query(
      "SELECT id, name, email, COALESCE(role, 'user') AS role, COALESCE(auth_provider, 'local') AS auth_provider, created_at FROM users WHERE id = $1",
      [userId]
    );
    if (userRes.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const filesRes = await pool.query(
      `SELECT
        id,
        title,
        COALESCE(category, 'General') AS category,
        is_pinned,
        is_favorite,
        is_archived,
        is_locked,
        is_deleted,
        created_at,
        updated_at
      FROM notes
      WHERE user_id = $1
      ORDER BY updated_at DESC`,
      [userId]
    );

    res.json({
      user: userRes.rows[0],
      files: filesRes.rows,
    });
  } catch (err) {
    next(err);
  }
};

// Streams a CSV report of users and their note file names (no note content)
export const downloadAdminReportCsv = async (req, res, next) => {
  try {
    const rowsRes = await pool.query(`
      SELECT
        u.id AS user_id,
        u.name AS user_name,
        u.email AS user_email,
        COALESCE(u.role, 'user') AS role,
        COALESCE(u.auth_provider, 'local') AS auth_provider,
        u.created_at AS user_joined_at,
        n.id AS file_id,
        n.title AS file_name,
        COALESCE(n.category, 'General') AS category,
        n.is_pinned,
        n.is_favorite,
        n.is_archived,
        n.is_locked,
        n.is_deleted,
        n.updated_at AS file_updated_at
      FROM users u
      LEFT JOIN notes n ON n.user_id = u.id
      ORDER BY u.id ASC, n.updated_at DESC NULLS LAST
    `);

    const headers = [
      'User ID',
      'User Name',
      'User Email',
      'Role',
      'Auth Provider',
      'Joined At',
      'File ID',
      'File Name',
      'Category',
      'Status',
      'Pinned',
      'Favorite',
      'Locked',
      'Last Updated',
    ];

    const csvLines = [headers.map(escapeCsvCell).join(',')];

    for (const row of rowsRes.rows) {
      let status = 'No Files';
      if (row.file_id) {
        if (row.is_deleted) status = 'Recycle Bin';
        else if (row.is_archived) status = 'Archived';
        else status = 'Active';
      }

      csvLines.push(
        [
          row.user_id,
          row.user_name,
          row.user_email,
          row.role,
          row.auth_provider,
          row.user_joined_at ? new Date(row.user_joined_at).toISOString() : '',
          row.file_id || '',
          row.file_name || '',
          row.file_id ? row.category : '',
          status,
          row.file_id ? (row.is_pinned ? 'Yes' : 'No') : '',
          row.file_id ? (row.is_favorite ? 'Yes' : 'No') : '',
          row.file_id ? (row.is_locked ? 'Yes' : 'No') : '',
          row.file_updated_at ? new Date(row.file_updated_at).toISOString() : '',
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }

    const csvContent = csvLines.join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="notespace-admin-report.csv"');
    res.send(csvContent);
  } catch (err) {
    next(err);
  }
};

// Promotes a user to admin or demotes back to regular user
export const updateUserRole = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;
    if (role !== 'admin' && role !== 'user') {
      return res.status(400).json({ message: 'Invalid role. Must be admin or user.' });
    }
    if (Number(userId) === Number(req.user.id) && role !== 'admin') {
      return res.status(400).json({ message: 'You cannot remove your own admin access.' });
    }

    const updated = await pool.query(
      "UPDATE users SET role = $1 WHERE id = $2 RETURNING id, name, email, COALESCE(role, 'user') AS role",
      [role, userId]
    );
    if (updated.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user: updated.rows[0] });
  } catch (err) {
    next(err);
  }
};

// Deletes a user account (notes/todos cascade automatically via FK)
export const deleteUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (Number(userId) === Number(req.user.id)) {
      return res.status(400).json({ message: 'You cannot delete your own admin account.' });
    }

    const deleted = await pool.query(
      'DELETE FROM users WHERE id = $1 RETURNING id, name, email',
      [userId]
    );
    if (deleted.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      message: 'User deleted successfully',
      deletedUser: deleted.rows[0],
    });
  } catch (err) {
    next(err);
  }
};
