import express from 'express';
import cors from 'cors';

import authRoutes from './routes/auth_routes.js';
import noteRoutes from './routes/notes_routes.js';
import todoRoutes from './routes/todos_routes.js';
import trashRoutes from './routes/trash_routes.js';

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use('/api/auth', authRoutes);
app.use('/api/notes', noteRoutes);

app.use('/api/todos', todoRoutes);
app.use('/api/trash', trashRoutes);

app.get('/api/health', (req, res)=>{
    res.json({status: 'ok'});
});

app.use((err, req, res, next) => {
    console.error(err);
    res.status(err.status || 500).json({message: err.message || 'Internal server error'});
});

export default app;