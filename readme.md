# Lvl 1 project Marty Sunshine 08/2025

MVP
```
Final-Lv1-Project/
├─ index.html
├─ shared/
│  ├─ base.css
│  ├─ nav.js
│  ├─ storage.js
│  ├─ linker.js
│  └─ ui.css
├─ home/
│  ├─ home.html
│  ├─ home.css
│  └─ home.js
├─ tasks/
│  ├─ tasks.html
│  ├─ tasks.css
│  └─ tasks.js
├─ notes/
│  ├─ notes.html
│  ├─ notes.css
│  └─ notes.js
├─ weather/
|  ├─ weather.html
|  ├─ weather.css
|  ├─ weather.js
|  └─ config.js
├─ widgets/
|  ├─ widgets.html
|  ├─ widgets.css
|  └─  widgets.js
└─ contact/
   ├─ contact.html
   ├─ contact.css
   └─ contact.js
```

# Personal Dashboard

A simple, responsive personal dashboard built with HTML, CSS, and JavaScript.  
Track your to-dos and notes, get a dynamic welcome message and local weather—all in one place!

---

## 🧰 Tech Stack

- **HTML**  
- **CSS** (Flexbox & Grid) CSS is super cringe btw. thank god for libraries 🐸
- **Vanilla JavaScript**  
- **OpenWeather API** (for weather widget)  
- **LocalStorage** (for persisting tasks & notes)

---

## ✨ Features

- ✅ **Dynamic Welcome Message**  
  Greets you based on the current time of day (morning/afternoon/evening).  
- ✅ **Weather Widget**  
  Fetches and displays real-time weather data from OpenWeather.  
- ✅ **To-Do List**  
  Add, complete, and remove tasks—persisted in LocalStorage.  
- ✅ **Notes Section**  
  Create, edit, and delete notes—persisted in LocalStorage.  
- ✅ **Section Navigation**  
  Switch between Home, Weather, Tasks, and Notes.  
- ✅ **Responsive Design**  
  Mobile-first layout that adapts seamlessly to desktop.

---

## 🛠️ Getting Started

Run index.html on your local live server via port (5500) or similar in your browser. This ain't no REACT so npm run dev ain't gonna work.

localStorage.clear();  = use this in your browser console if you wanna clean your localStorage memory or when making/testing changes such as toaster, animations etc...
