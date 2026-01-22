# ☁️ Cloud Storage Project (Google Drive–Like Application)

A full-stack **Cloud Storage / Drive application** inspired by Google Drive.  
Users can securely upload, manage, organize, and share files using folders with a modern UI.

---

## 🚀 Features

### 🔐 Authentication
- User Registration & Login
- JWT-based authentication
- Secure password hashing with **bcrypt**
- Token stored in browser (localStorage)

### 📁 Folder Management
- Create folders
- Rename folders
- Delete folders (recursive)
- Navigate inside folders
- Back navigation
- Root folder per user

### 📄 File Management
- Upload files
- Drag & drop upload
- Download files
- Rename files
- Delete files
- Move files between folders
- File listing per folder

### 🔗 File Sharing
- Generate public share links
- Shared files downloadable without login
- Secure, time-limited AWS S3 signed URLs

### 🔍 Search
- Search files & folders by name

### 🎨 UI / UX
- Google Drive–like layout
- Sidebar + Topbar
- Search bar
- Profile & Logout
- Three-dot context menus
- Click outside to close menus
- Drag & drop support

---

## 🛠 Tech Stack

### Frontend
- React (Vite)
- Axios
- CSS (custom Drive-like UI)

### Backend
- Node.js
- Express.js
- PostgreSQL
- JWT Authentication
- Multer (file uploads)
- AWS S3 (storage)
- AWS SDK v3

---

## 📂 Project Structure

