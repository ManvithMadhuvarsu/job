# 🚀 QUICK START - 5 Minutes to Running App

## ⚡ **FASTEST WAY TO RUN**

### **Step 1: Start Backend (Terminal 1)**
```bash
cd backend
pip install -r requirements.txt
python app.py
```
✅ Backend running on http://localhost:5000

### **Step 2: Start Frontend (Terminal 2)**
```bash
cd frontend
npm install
npm start
```
✅ Frontend opens automatically at http://localhost:3000

### **Step 3: Test It!**
1. Upload your resume PDF
2. See your extracted profile
3. Click "Search Jobs"
4. Download Excel with results!

---

## 📦 **WHAT YOU NEED**

- Python 3.8+ ([Download](https://www.python.org/downloads/))
- Node.js 14+ ([Download](https://nodejs.org/))
- Your resume in PDF format

---

## 🎯 **FIRST TIME SETUP**

### Windows:
```bash
# Backend
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py

# Frontend (new terminal)
cd frontend
npm install
npm start
```

### Mac/Linux:
```bash
# Backend
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py

# Frontend (new terminal)
cd frontend
npm install
npm start
```

---

## ✅ **YOU'RE DONE!**

Open http://localhost:3000 and start finding jobs!

---

## 🐛 **ISSUES?**

**Backend won't start:**
```bash
pip install --upgrade pip
pip install -r requirements.txt --force-reinstall
```

**Frontend won't start:**
```bash
rm -rf node_modules package-lock.json
npm cache clean --force
npm install
```

**Can't connect:**
- Make sure backend is running on port 5000
- Check no firewall blocking
- Try http://127.0.0.1:3000 instead

---

## 🎉 **WORKS FOR ANYONE!**

This app is now deployable for:
- ✅ Your friends
- ✅ Your portfolio
- ✅ Production use
- ✅ Anyone with a resume!

**See DEPLOYMENT.md for cloud deployment guide**
