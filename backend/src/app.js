import express from 'express';
import cors from 'cors';

import authRoutes from './routes/auth_routes.js';
import noteRoutes from './routes/notes_routes.js';
import todoRoutes from './routes/todos_routes.js';
import trashRoutes from './routes/trash_routes.js';
import adminRoutes from './routes/admin_routes.js';

const app = express();

app.use( //allow req from configured frontend origin with credentials
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use('/api/auth', authRoutes); //mount auth features from the auth_routes module
app.use('/api/notes', noteRoutes); //mount auth features from the notes_route module

app.use('/api/todos', todoRoutes); //mount auth features from the todos_route module
app.use('/api/trash', trashRoutes); //mount auth features from the trash_route module
app.use('/api/admin', adminRoutes); //mount RBAC admin endpoints

app.get('/api/health', (req, res)=>{
    res.json({status: 'ok'});
});

app.use((err, req, res, next) => { // for global error handler
    console.error(err);
    res.status(err.status || 500).json({message: err.message || 'Internal server error'});
});

export default app;