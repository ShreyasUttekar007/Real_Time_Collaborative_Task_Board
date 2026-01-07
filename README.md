# Real-Time Collaborative Task Board

A real-time, collaborative task management board where multiple users can create, view, update, and manage tasks simultaneously. All task changes sync instantly across connected clients using WebSockets (Socket.io). The project demonstrates full-stack development using React, Node.js, Express, PostgreSQL, WebSockets, and role-based access control.

---

## Tech Stack

### Frontend
- React (Vite + TypeScript)
- Tailwind CSS
- Socket.io Client

### Backend
- Node.js
- Express.js
- PostgreSQL
- Socket.io
- JWT Authentication

---

## Core Features

### Task Management
- Create, read, update, and delete tasks
- Task fields:
  - Title
  - Description
  - Status: **To Do / In Progress / Done**

### Real-Time Collaboration
- Task creation, updates, and deletion sync instantly across all connected users
- Real-time active user count displayed on the board

### Authentication
- Username & password login
- JWT-based authentication
- Protected routes on frontend and backend

---

## User Roles & Permissions

### Manager
- Create, update, and delete tasks
- Assign tasks to employees
- Change task status for any user
- View all tasks
- View active users and their roles

### Employee
- View only assigned tasks
- Update status of assigned tasks
- Cannot delete tasks created by others
- Limited task creation (optional)

---

## Project Structure

Real_Time_Collaborative_Task_Board/
│
├── Client/ # React (Vite + TypeScript)
││ ├── src/
││ ├── .env
││ └── .env.example
│
├── Server/ # Node.js + Express + PostgreSQL + Socket.io
││ ├── src/
││ ├── migrations/
││ ├── .env
││ └── .env.example
│
└── README.md


---

## Prerequisites
- Node.js (v18 or higher)
- PostgreSQL (v14 or higher)
- npm / yarn / pnpm

---

## Step-by-Step Setup

### 1️⃣ Install Dependencies

Open **two terminals**.

#### Backend

cd Server
npm install

##### Backend runs on:
http://localhost:5000

#### Frontend

cd Client
npm install

##### Frontend runs on:
http://localhost:5173


## PostgreSQL Database Setup

- Create database:

CREATE DATABASE task_board;

###
- Run migration:

psql -U postgres -d task_board -f Server/migrations/001_init.sql

# API Overview
## Authentication

POST /api/auth/login

GET /api/auth/me

## Tasks

GET /api/tasks

- Manager: all tasks

- Employee: assigned tasks only

POST /api/tasks

PATCH /api/tasks/:id

DELETE /api/tasks/:id

## Users (Manager only)

GET /api/users

# Socket.io Events
## Server → Client

- active_users

- task_created

- task_updated

- task_deleted

## Client → Server

- auth_join