// firebase.js
// 1) Create Firebase project (console.firebase.google.com)
// 2) Enable Authentication (Email/Password) and Firestore (Native mode)
// 3) Replace the firebaseConfig below with your project's values

const firebaseConfig = {
    apiKey: "AIzaSyAU5nZjS86emIba_XqWyaCU26CA5BPfq-A",
    authDomain: "dream-builder-3d685.firebaseapp.com",
    projectId: "dream-builder-3d685",
    storageBucket: "dream-builder-3d685.firebasestorage.app",
    messagingSenderId: "1051381116298",
    appId: "1:1051381116298:web:f0dcc30ade4d2dbcc8ac73",
    measurementId: "G-L619F1PW9V"
  };

// Initialize firebase (compat layer used for simplicity)
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
