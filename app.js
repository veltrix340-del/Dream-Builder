// app.js
// Handles UI, auth, Firestore CRUD for transactions & goals

// UI refs
const authSection = document.getElementById('auth');
const appSection = document.getElementById('app');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const gotoRegister = document.getElementById('gotoRegister');
const gotoLogin = document.getElementById('gotoLogin');
const loginBtn = document.getElementById('loginBtn');
const regBtn = document.getElementById('regBtn');
const loginEmail = document.getElementById('loginEmail');
const loginPwd = document.getElementById('loginPwd');
const regEmail = document.getElementById('regEmail');
const regPwd = document.getElementById('regPwd');
const regName = document.getElementById('regName');
const loginMsg = document.getElementById('loginMsg');
const regMsg = document.getElementById('regMsg');
const userArea = document.getElementById('userArea');
const userName = document.getElementById('userName');
const logoutBtn = document.getElementById('logoutBtn');

// App UI
const addTxBtn = document.getElementById('addTxBtn');
const refreshBtn = document.getElementById('refreshBtn');
const txType = document.getElementById('txType');
const txAmount = document.getElementById('txAmount');
const txCategory = document.getElementById('txCategory');
const txDate = document.getElementById('txDate');
const txNote = document.getElementById('txNote');
const txList = document.getElementById('txList');

const addGoalBtn = document.getElementById('addGoalBtn');
const goalName = document.getElementById('goalName');
const goalAmount = document.getElementById('goalAmount');
const goalDate = document.getElementById('goalDate');
const goalsList = document.getElementById('goalsList');

const sumIncome = document.getElementById('sumIncome');
const sumExpense = document.getElementById('sumExpense');
const sumBalance = document.getElementById('sumBalance');

const calcBtn = document.getElementById('calcBtn');

// Helpers
const fmt = n => '₹' + (Number(n||0).toLocaleString('en-IN'));

// Show/hide
gotoRegister.onclick = () => { registerForm.classList.remove('hidden'); loginForm.classList.add('hidden'); loginMsg.textContent=''; }
gotoLogin.onclick = () => { registerForm.classList.add('hidden'); loginForm.classList.remove('hidden'); regMsg.textContent=''; }

// Auth actions
regBtn.onclick = async () => {
  const email = regEmail.value.trim();
  const pwd = regPwd.value;
  const name = regName.value.trim() || 'User';
  regMsg.textContent = 'Creating account...';
  try{
    const userCred = await auth.createUserWithEmailAndPassword(email, pwd);
    await userCred.user.updateProfile({ displayName: name });
    // create user doc
    await db.collection('users').doc(userCred.user.uid).set({
      name, email, createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    regMsg.textContent = 'Account created. Logging in...';
  }catch(err){
    regMsg.textContent = err.message;
  }
};

loginBtn.onclick = async () => {
  const email = loginEmail.value.trim();
  const pwd = loginPwd.value;
  loginMsg.textContent = 'Logging in...';
  try{
    await auth.signInWithEmailAndPassword(email, pwd);
    loginMsg.textContent = '';
  }catch(err){ loginMsg.textContent = err.message; }
};

logoutBtn.onclick = async () => {
  await auth.signOut();
};

// Listen auth state
let currentUser = null;
auth.onAuthStateChanged(async user => {
  if(user){
    currentUser = user;
    // show app
    authSection.classList.add('hidden');
    appSection.classList.remove('hidden');
    userArea.classList.remove('hidden');
    userName.textContent = user.displayName || user.email;
    txDate.value = new Date().toISOString().slice(0,10);
    loadAll();
  } else {
    currentUser = null;
    authSection.classList.remove('hidden');
    appSection.classList.add('hidden');
    userArea.classList.add('hidden');
  }
});

// Firestore paths: users/{uid}/transactions   and users/{uid}/goals

async function addTransaction(){
  if(!currentUser) return alert('Not logged in');
  const amount = Number(txAmount.value || 0);
  if(!amount || amount <= 0) return alert('Enter valid amount');
  const doc = {
    type: txType.value,
    amount,
    category: txCategory.value || 'Other',
    date: txDate.value || new Date().toISOString().slice(0,10),
    note: txNote.value || '',
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  };
  await db.collection('users').doc(currentUser.uid).collection('transactions').add(doc);
  txAmount.value = ''; txCategory.value=''; txNote.value='';
  loadTransactions();
}

async function loadTransactions(){
  if(!currentUser) return;
  txList.innerHTML = 'Loading...';
  const snap = await db.collection('users').doc(currentUser.uid).collection('transactions').orderBy('createdAt','desc').limit(200).get();
  if(snap.empty){ txList.innerHTML = '<div class="small muted">No transactions yet</div>'; return; }
  txList.innerHTML = '';
  let inc=0, exp=0;
  snap.forEach(doc => {
    const d = doc.data();
    const id = doc.id;
    if(d.type === 'income') inc += Number(d.amount||0); else exp += Number(d.amount||0);
    const row = document.createElement('div');
    row.className = 'tx';
    row.innerHTML = `<div>
      <strong>${d.type.toUpperCase()} ${fmt(d.amount)}</strong> • ${d.category} • ${d.date}
      <div class="small muted">${d.note || ''}</div>
    </div>
    <div>
      <button class="btn ghost" data-id="${id}" data-act="delete-tx">Delete</button>
    </div>`;
    txList.appendChild(row);
  });
  sumIncome.textContent = fmt(inc);
  sumExpense.textContent = fmt(exp);
  sumBalance.textContent = fmt(inc - exp);

  // attach delete handlers
  Array.from(document.querySelectorAll('[data-act="delete-tx"]')).forEach(b=>{
    b.onclick = async (ev)=>{
      const id = ev.target.dataset.id;
      if(!confirm('Delete transaction?')) return;
      await db.collection('users').doc(currentUser.uid).collection('transactions').doc(id).delete();
      loadTransactions();
    };
  });
}

async function addGoal(){
  if(!currentUser) return alert('Not logged in');
  const name = goalName.value.trim(); const amount = Number(goalAmount.value||0);
  if(!name || !amount) return alert('Enter name & amount');
  const doc = { name, target_amount: amount, target_date: goalDate.value||'', createdAt: firebase.firestore.FieldValue.serverTimestamp() };
  await db.collection('users').doc(currentUser.uid).collection('goals').add(doc);
  goalName.value=''; goalAmount.value=''; goalDate.value='';
  loadGoals();
}

async function loadGoals(){
  if(!currentUser) return;
  goalsList.innerHTML = 'Loading...';
  const snap = await db.collection('users').doc(currentUser.uid).collection('goals').orderBy('createdAt','desc').get();
  if(snap.empty){ goalsList.innerHTML = '<div class="small muted">No goals yet</div>'; return; }
  goalsList.innerHTML = '';
  snap.forEach(doc => {
    const d = doc.data(); const id = doc.id;
    const div = document.createElement('div');
    div.className = 'tx';
    div.innerHTML = `<div>
      <strong>${d.name}</strong> • ${fmt(d.target_amount)} • by ${d.target_date || '—'}
      <div class="small muted">Created</div>
    </div>
    <div>
      <button class="btn ghost" data-id="${id}" data-act="delete-goal">Delete</button>
    </div>`;
    goalsList.appendChild(div);
  });
  Array.from(document.querySelectorAll('[data-act="delete-goal"]')).forEach(b=>{
    b.onclick = async (ev)=>{
      const id = ev.target.dataset.id;
      if(!confirm('Delete goal?')) return;
      await db.collection('users').doc(currentUser.uid).collection('goals').doc(id).delete();
      loadGoals();
    };
  });
}

async function loadAll(){
  loadTransactions();
  loadGoals();
}

addTxBtn.onclick = addTransaction;
refreshBtn.onclick = loadAll;
addGoalBtn.onclick = addGoal;
calcBtn.onclick = async ()=>{
  // Suggest saving per month for first goal
  if(!currentUser) return;
  const snap = await db.collection('users').doc(currentUser.uid).collection('goals').orderBy('createdAt','desc').limit(1).get();
  if(snap.empty) return alert('No goal found');
  const g = snap.docs[0].data();
  // compute balance
  const txSnap = await db.collection('users').doc(currentUser.uid).collection('transactions').get();
  let inc=0, exp=0;
  txSnap.forEach(t=>{ if(t.data().type==='income') inc+=Number(t.data().amount||0); else exp+=Number(t.data().amount||0); });
  const balance = inc - exp;
  const remaining = Math.max(0, g.target_amount - balance);
  if(!g.target_date) return alert(`Remaining: ${fmt(remaining)} — set target date to get monthly plan`);
  const monthsLeft = Math.max(1, Math.ceil((new Date(g.target_date) - new Date())/(1000*60*60*24*30)));
  const perMonth = Math.ceil(remaining / monthsLeft);
  alert(`Goal: ${g.name}\nRemaining: ${fmt(remaining)}\nMonths left: ${monthsLeft}\nSuggested saving per month: ${fmt(perMonth)}`);
};

// quick on load
window.addEventListener('load', () => {
  // nothing — wait for auth state
});
