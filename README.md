# 🌍 TheesAI - Smart Journey Assistant

TheesAI is a full-stack AI travel planning application that helps travelers plan routes, compare travel options, and receive intelligent recommendations.

## 🚀 Getting Started

Follow these steps to set up the project on your machine.

### 📋 Prerequisites
- [Node.js](https://nodejs.org/) (LTS version)
- [Python 3.11+](https://www.python.org/downloads/)
- [MongoDB Atlas Account](https://www.mongodb.com/cloud/atlas)

---

## 🛠️ Installation Step-by-Step

### 1. Database Setup (MongoDB Atlas)
1. Create a free cluster on MongoDB Atlas.
2. Create a Database User and save the password.
3. In **Network Access**, add `0.0.0.0/0` (Allow access from anywhere).
4. Get your connection string from the **Connect** -> **Drivers** section.

### 2. Backend Setup
Navigate to the `backend` folder:
```bash
cd backend
```
Install dependencies:
```bash
pip install -r requirements.txt
```
Create a `.env` file in the `backend` folder:
```env
MONGO_URL=your_mongodb_connection_string
DB_NAME=theesai_db
CORS_ORIGINS=*
```
*Tip: If your password contains `@`, replace it with `%40`.*

### 3. Frontend Setup
Navigate to the `frontend` folder:
```bash
cd frontend
```
Install dependencies:
```bash
npm install --legacy-peer-deps
npm install ajv --save-dev --legacy-peer-deps
```
Create a `.env` file in the `frontend` folder:
```env
REACT_APP_BACKEND_URL=http://localhost:8000
```

---

## 🏃 How to Run

### Start the Backend
```bash
cd backend

```
Backend will be live at: `http://localhost:8000`

### Start the Frontend
```bash
cd frontend
npm start
```
Frontend will be live at: `http://localhost:3000`

---

## 🌟 Key Features
- **Route Comparison**: Cost, travel time, and carbon footprint for multiple routes.
- **Journey Dashboard**: Nearby food, hotels, and fuel stations.
- **Weather Intelligence**: Live weather for your trip.
- **Eco-Tracker**: Tree equivalent carbon footprint tracking.
- **Budget Planner**: Destination suggestions based on your budget.
- **AI Travel Assistant**: Conversational AI for trip planning.
