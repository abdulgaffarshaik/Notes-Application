import pool from '../config/db.js';

//fetching all trash data 
export const getTrash = async (req, res, next) =>{
    try{
        const notesRes = await pool.query(
            `select * from notes where user_id = $1 and is_deleted = true order by deleted_at desc`,
            [req.user.id]
        );
        const todosRes = await pool.query(
            `select * from todos where user_id = $1 and is_deleted = true order by deleted_at desc`,
            [req.user.id]
        );

        res.json({
            notes: notesRes.rows,
            todos: todosRes.rows,
        });
    }
    catch(err){
        next(err);
    }
};

// restoring the trash data by the notes and todos by their id
export const restoreItem = async(req, res, next) =>{
    try{
        const {type, id} = req.params;
        const table = type === 'todos' ? 'todos' : 'notes';

        const result = await pool.query(
            `update ${table} set is_deleted = false, deleted_at = null where id = $1 and user_id = $2 and is_deleted = true returning *`,
            [id, req.user.id]
        );

        if(result.rows.length === 0){
            return res.status(404).json({
                message: 'Item not found in recycle bin'
            });
        }
        res.json({
            message: 'restored successfully', item: result.rows[0]
        });
    }
    catch(err){
        next(err);
    }
};

// permenantly deleting the item by id
export const permanentDeleteItem = async(req, res, next) => {
    try{
        const {type, id} = req.params;
        const table = type === 'todos' ? 'todos' : 'notes';
        const result = await pool.query(
            `delete from ${table} where id = $1 and user_id = $2 and is_deleted = true returning id`,
            [id, req.user.id]
        );
        if (result.rows.length === 0){
            return res.status(404).json({
                message: 'Item not found in Recycle Bin'
            });
        }
        res.json({
            message: 'permanently deleted', id: Number(id)
        });
    }
    catch(err){
        next(err);
    }
};

//removing all items from recycle bin
export const emptyTrash = async(req, res, next) =>{
    try{
        await pool.query('delete from notes where user_id = $1 and is_deleted = true', [req.user.id]);
        await pool.query('delete from todos where user_id = $1 and is_deleted = true', [req.user.id]);
        res.json({
            message: 'recycle bin emptied'
        });
    }
    catch(err){
        next(err);
    }
};


