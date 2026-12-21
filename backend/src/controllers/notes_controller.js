import pool from '../config/db.js';


/*fetching the Notes by using the queries as while searching the notes by wirting query ex: ?view=all then it fetches the all notes 
and implemented by searching as locked one and archived one and category searches and sorting also */
export const getNotes = async(req, res, next) =>{
    try{
        const {search = '', view = 'all', sort = 'newest', category = ''} = req.query;
        const values = [req.user.id];
        let query = 'select * from notes where user_id = $1 and is_deleted = false';

        if(view === 'archived'){
            query = query + ' and is_archived = true';
        }
        else if(view === 'locked'){
            query = query + ' and is_locked = true';
        }
        else if(view === 'favorites'){
            query = query + ' and is_favorite = true and is_archived = false and is_locked = false';
        }
        else if(view === 'reminders'){
            query = query + ' and reminder_at is not null and is_archived = false';
        }
        else{
            query = query + ' and is_archived = false and is_locked = false';
        }

        if (category && category !== 'All'){
            values.push(category);
            query = query + ` and category = $${values.length}`;
        }

        if (search){
            values.push(`%${search}%`);
            query = query + ` and (title ilike $${values.length} or content ilike $${values.length})`;
        }

        if(view === 'reminders'){
            query = query + ' order by reminder_at asc'
        }
        else if (sort === 'oldest'){
            query = query + ' order by is_pinned desc, updated_at asc';
        }
        else if(sort === 'title'){
            query = query + ' order by is_pinned desc, title asc';
        }
        else{
            query = query + ' order by is_pinned desc, updated_at desc';
        }

        const result = await pool.query(query, values);
        res.json({count: result.rows.length, notes: result.rows});
    }
    catch(err){
        next(err);
    }
};

// creating the Notes wth the required payload
export const createNote = async(req, res, next) =>{
    try{
        const {title = 'Untitled', content = '', color = '#ffffff', is_pinned = false, is_favorite = false, category = 'General', is_archived = false, is_locked = false, reminder_at = null} = req.body;
        const result = await pool.query(
            `insert into notes(user_id, title, content, color, is_pinned, is_favorite, category, is_archived, is_locked, reminder_at) values($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning *`,
            [req.user.id, title.trim() || 'Untitled', content, color, is_pinned, is_favorite, category || 'General', is_archived, is_locked, reminder_at || null]
        );
        res.status(201).json(result.rows[0]);
    }
    catch(err){
        next(err);
    }
};

// updating the Note by their id and payload as it requies

export const updateNote = async (req, res, next) => {
    try{
        const {id} = req.params;
        const {title, content, color, is_pinned, is_favorite, category, is_archived, is_locked, reminder_at} = req.body;
        
        const existing = await pool.query(
            'select * from notes where id = $1 and user_id = $2 and is_deleted = false',
            [id, req.user.id]
        );
        if(existing.rows.length === 0){
            return res.status(404).json({
                message: 'Note not found'
            });
        }

        const current = existing.rows[0];
        const result = await pool.query(
            `update notes set title = $1, content = $2, color = $3, is_pinned = $4, is_favorite = $5, category = $6, is_archived = $7, is_locked = $8, reminder_at = $9, updated_at = now() where id = $10 and user_id = $11 returning *`,
            [title ?? current.title, content ?? current.content, color ?? current.color, is_pinned ?? current.is_pinned, is_favorite ?? current.is_favorite, category ?? current.category, is_archived ?? current.is_archived, is_locked ?? current.is_locked, reminder_at !== undefined ? reminder_at : current.reminder_at, id, req.user.id]
        );
        res.json(result.rows[0]);
    }
    catch(err){
        next(err);
    }
};

// deleting the note by their id
export const deleteNote = async(req, res, next) => {
    try{
        const {id} = req.params;
        const result = await pool.query(
            `update notes set is_deleted = true, deleted_at = now(), is_pinned = false where id = $1 and user_id = $2 and is_deleted = false returning id`,
            [id, req.user.id]
        );

        if(result.rows.length === 0){
            return res.status(404).json({
                message: 'Note not found'
            });
        }
        res.json({message: 'Moved to Recently Bin', id: Number(id)});
    }
    catch(err){
        next(err);
    }
};