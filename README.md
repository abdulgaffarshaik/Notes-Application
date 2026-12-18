# Notes Application

A full-stack notes and to-do application built with React, Node.js/Express, and PostgreSQL.

## Features

- User signup, login, and password reset
- Create, edit, pin, archive, color-code, and search notes
- Rich text editor (formatting, links, images, alignment)
- Lock sensitive notes with a separate password
- Set reminders for notes and tasks
- To-do list management
- Recycle bin to restore or permanently delete notes and tasks
- Export notes as PDF

## Tech Stack

- **Frontend:** React, Vite, React Router, TipTap, jsPDF
- **Backend:** Node.js, Express, PostgreSQL, JWT, bcryptjs

## Setup Instructions

### 1. Database
Create a PostgreSQL database and run the schema file:

```bash
psql -U postgres -d your_db_name -f backend/database/schema.sql
```

### 2. Backend
```bash
cd backend
npm install
```

Create a `.env` file in the `backend` folder:
```env
port=5000
db_user=postgres
db_host=localhost
db_name=your_db_name
db_password=your_db_password
db_port=5432
jwt_secret_key=your_secret_key
CLIENT_URL=http://localhost:5173
```

Run the backend:
```bash
npm start
```

### 3. Frontend
Open another terminal:
```bash
cd frontend
npm install
npm run dev
```

If needed, create a `.env` file in the `frontend` folder:
```env
VITE_API_URL=http://localhost:5000/api
```

Open `http://localhost:5173` in your browser.