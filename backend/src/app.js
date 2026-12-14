import express from 'express';

import authRoutes from './routes/auth_routes.js';
import noteRoutes from './routes/notes_routes.js';

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/notes', noteRoutes);

app.get('/api/health', (req, res)=>{
    res.json({status: 'ok'});
});

app.use((err, req, res, next) => {
    console.error(err);
    res.status(err.status || 500).json({message: err.message || 'Internal server error'});
});

export default app;