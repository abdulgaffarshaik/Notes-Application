import pool from '../config/db.js';

// fetching the reminders 
export const getTodos = async (req, res, next) => {
    try {
        const result = await pool.query(
            `select *, (reminder_at is not null and reminder_at < now() and is_completed = false) as is_overdue from todos where user_id = $1 and is_deleted = false order by is_completed asc, reminder_at asc nulls last, created_at desc`,
            [req.user.id]
        );
        res.json(result.rows);
    }
    catch(err){
        next(err);
    }
};

// creating a new reminder

export const createTodo = async (req, res, next) => {
    try{
        const {task_text, reminder_at = null, repeat_type = 'once'} = req.body;
        if(!task_text || !task_text.trim()){
            return res.status(400).json({
                message: 'Task text is required'
            });
        }

        const result = await pool.query(
            `insert into todos(user_id, task_text, reminder_at, repeat_type) values ($1, $2, $3, $4) returning *`,
            [req.user.id, task_text.trim(), reminder_at || null, repeat_type]
        );
        res.status(201).json(result.rows[0]);

    }
    catch(err){
        next(err);
    }
};

//updating the reminder by id and req payload
export const updateTodo = async(req, res, next) =>{
    try{
        const {id} = req.params;
        const {task_text, is_completed, reminder_at, repeat_type} = req.body;

        const existing = await pool.query(
            `select * from todos where id = $1 and user_id = $2 and is_deleted = false`,
            [id, req.user.id]
        );

        if (existing.rows.length === 0){
            return res.status(404).json({
                message: 'Todo not found'
            });
        }
        const current = existing.rows[0];
        const result = await pool.query(
            `update todos set task_text = $1, is_completed = $2, reminder_at = $3, repeat_type = $4 where id = $5 and user_id = $6 returning *`,
            [task_text ?? current.task_text, is_completed ?? current.is_completed, reminder_at !== undefined ? reminder_at : current.reminder_at, repeat_type ?? current.repeat_type, id, req.user.id]
        );
        res.json(result.rows[0]);
    } 
    catch(err){
        next(err);
    }
};

// deleting the reminder by using id
export const deleteTodo = async (req, res, next) => {
    try{
        const {id} = req.params;
        const result = await pool.query(
            `update todos set is_deleted = true, deleted_at = now() where id = $1 and user_id = $2 and is_deleted = false returning id`,
            [id, req.user.id]
        );
        if(result.rows.length == 0){
            return res.status(404).json({message: 'Todod not found'});
        }
        res.json({
            message: 'Moved to Recycle Bin', id: Number(id)
        });

    }

    catch(err){
        next(err);
    }
};

