# Blog Platform with Comments

A full-stack blogging platform built with React, Node.js, Express, and MongoDB.

## Features
- User registration and login with JWT authentication
- Create, edit, and delete blog posts
- Public blog feed
- Comment on posts
- Delete your own comments
- Responsive UI
- RESTful backend APIs
- MongoDB database integration

## Project Structure
- `frontend/` — React + Vite client
- `backend/` — Node.js + Express REST API

## Local Setup

### Backend
```bash
cd backend
npm install
copy .env.example .env
npm run dev
```

Set these values in `.env`:
`PORT=5000`
`MONGO_URI=your_mongodb_connection_string`
`JWT_SECRET=your_secret_key`

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Open the URL shown by Vite, normally `http://localhost:5173`.

## Deployment
- Backend: Render, Railway, or another Node.js host
- Database: MongoDB Atlas
- Frontend: GitHub Pages, Vercel, or Netlify

Before deploying, set the frontend API URL to your deployed backend URL.
