
// Enhanced client-side app with improved UX: toasts, debounced search, nicer modal handling
const SAMPLE_KEY = 'events_sample_v2';
const ATTENDEES_KEY = 'attendees_sample_v2';

// sample seed
const sampleEvents = [
  {id:1,title:"Inter-College Hackathon",date:"2025-11-20T10:00",venue:"Hall A",capacity:200,regs:130,desc:"24-hour coding competition."},
  {id:2,title:"Guest Lecture: AI in Education",date:"2025-11-10T14:00",venue:"Auditorium",capacity:300,regs:210,desc:"Talk by industry expert."},
  {id:3,title:"Cultural Night",date:"2025-12-05T18:30",venue:"Open Grounds",capacity:1000,regs:600,desc:"Music, dance and performances."},
];

function ensureSampleData(){
  if(!localStorage.getItem(SAMPLE_KEY)) localStorage.setItem(SAMPLE_KEY, JSON.stringify(sampleEvents));
  if(!localStorage.getItem(ATTENDEES_KEY)) localStorage.setItem(ATTENDEES_KEY, JSON.stringify([]));
}
ensureSampleData();

/* --- Authentication & User Management (simple localStorage) --- */
const USERS_KEY = 'ev_users_v1';
const CURRENT_USER_KEY = 'ev_current_user_v1';

// seed admin user if not present
function ensureUsers(){
  let u = JSON.parse(localStorage.getItem(USERS_KEY) || 'null');
  if(!u){
    u = [{id:1,name:'Admin',role:'admin'},{id:2,name:'Guest Student',role:'student'}];
    localStorage.setItem(USERS_KEY, JSON.stringify(u));
  }
}
ensureUsers();

function getUsers(){ return JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); }
function saveUsers(u){ localStorage.setItem(USERS_KEY, JSON.stringify(u)); }

function loginUser(user){
  // user: {name, role}. create if new
  const users = getUsers();
  let match = users.find(x=> x.name === user.name && x.role === user.role);
  if(!match){
    const id = Date.now();
    match = {id, name:user.name, role:user.role};
    users.push(match);
    saveUsers(users);
  }
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(match));
  applyAuthUI();
}

function logoutUser(){
  localStorage.removeItem(CURRENT_USER_KEY);
  applyAuthUI();
}

function getCurrentUser(){ try{ return JSON.parse(localStorage.getItem(CURRENT_USER_KEY) || 'null'); } catch(e){ return null; } }

function isAdmin(){ const u = getCurrentUser(); return u && u.role === 'admin'; }

// Apply auth-based UI adjustments
function applyAuthUI(){
  const navAuth = document.getElementById('navAuth');
  const user = getCurrentUser();
  if(navAuth){
    if(user){
      navAuth.textContent = user.name + ' • Sign out';
      navAuth.href = '#';
      navAuth.onclick = (e)=>{ e.preventDefault(); logoutUser(); return false; };
    } else {
      navAuth.textContent = 'Sign in';
      navAuth.href = 'login.html';
      navAuth.onclick = null;
    }
  }
  // show/hide admin-only elements
  document.querySelectorAll('.admin-only').forEach(el=>{
    el.style.display = isAdmin() ? '' : 'none';
  });
  // enable/disable export button
  document.querySelectorAll('.admin-export').forEach(el=>{
    el.style.display = isAdmin() ? '' : 'none';
  });
  // show/hide users link
  const usersLink = document.querySelector('a[href="users.html"]');
  if(usersLink) usersLink.style.display = isAdmin() ? '' : 'none';
}

// ensure applied on load
document.addEventListener('DOMContentLoaded', applyAuthUI);


function getEvents(){ return JSON.parse(localStorage.getItem(SAMPLE_KEY) || '[]'); }
function saveEvents(arr){ localStorage.setItem(SAMPLE_KEY, JSON.stringify(arr)); }
function getAttendees(){ return JSON.parse(localStorage.getItem(ATTENDEES_KEY) || '[]'); }
function saveAttendees(arr){ localStorage.setItem(ATTENDEES_KEY, JSON.stringify(arr)); }

// small helpers
function elq(selector){ return document.querySelector(selector); }
function elqa(selector){ return Array.from(document.querySelectorAll(selector)); }

function showToast(msg, timeout=1800){
  const t = document.createElement('div'); t.className='toast'; t.textContent=msg;
  document.body.appendChild(t);
  setTimeout(()=> t.style.opacity='0.0', timeout-300);
  setTimeout(()=> t.remove(), timeout);
}

// debounce
function debounce(fn, wait=250){
  let t;
  return (...args)=> { clearTimeout(t); t=setTimeout(()=> fn(...args), wait); }
}

// Dashboard
function renderDashboard(){
  const events = getEvents();
  const regs = getAttendees().length;
  elq('#eventsCount').textContent = events.length;
  elq('#regsCount').textContent = regs;
  elq('#checkinCount').textContent = getAttendees().filter(a=>a.checked).length;
  elq('#ticketsSold').textContent = Math.floor(getAttendees().length*0.15);
  const ul = elq('#upcomingList');
  if(!ul) return;
  ul.innerHTML = '';
  events.sort((a,b)=> new Date(a.date)-new Date(b.date)).slice(0,6).forEach(ev=>{
    const div = document.createElement('div'); div.className='event-row';
    div.innerHTML = `<div class="event-thumb" style="background:linear-gradient(135deg,#ecfeff,#e6fffa);color:#014f43">${ev.title.split(' ')[0]}</div>
      <div style="flex:1" class="event-info"><strong>${ev.title}</strong><div class="event-meta">${new Date(ev.date).toLocaleString()} • ${ev.venue}</div></div>
      <div style="text-align:right"><div class="small muted">Registrations</div><div style="font-weight:800">${ev.regs}/${ev.capacity}</div></div>`;
    ul.appendChild(div);
  });
}

// Events page
function initEventsPage(){
  renderEventsTable();
  elq('#newEventBtn').addEventListener('click', ()=> openModal('Create Event') );
  const s = elq('#search');
  if(s) s.addEventListener('input', debounce(renderEventsTable, 220));
  // close modal on backdrop click
  const mb = elq('#modalBackdrop');
  if(mb) mb.addEventListener('click', (e)=> { if(e.target===mb) closeModal(); });
}

function openModal(title='Create Event', data=null){
  elq('#modalBackdrop').style.display='flex';
  elq('#modalTitle').textContent = title;
  elq('#evTitle').value = data?.title || '';
  elq('#evDate').value = data?.date || '';
  elq('#evVenue').value = data?.venue || '';
  elq('#evCapacity').value = data?.capacity || '';
  elq('#evDesc').value = data?.desc || '';
  // default save behavior
  window.saveEvent = function(){ if(!isAdmin()){ alert('Only admins can create or update events.'); closeModal(); return; }
    const title = elq('#evTitle').value || 'Untitled';
    const date = elq('#evDate').value || new Date().toISOString();
    const venue = elq('#evVenue').value || 'TBD';
    const capacity = parseInt(elq('#evCapacity').value) || 100;
    const desc = elq('#evDesc').value || '';
    const events = getEvents();
    const id = Date.now();
    events.push({id,title,date,venue,capacity,regs:0,desc});
    saveEvents(events);
    renderEventsTable(); renderDashboard();
    closeModal();
    showToast('Event created');
  }
}

function closeModal(){ elq('#modalBackdrop').style.display='none'; }

function saveEvent(){ /* placeholder overwritten in openModal when editing/creating */ }

// render events table
function renderEventsTable(){
  const container = elq('#eventsTable');
  if(!container) return;
  const q = (elq('#search')?.value || '').toLowerCase();
  const events = getEvents().filter(e=> e.title.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q));
  let html = '<table class="table"><thead><tr><th>Title</th><th>Date</th><th>Venue</th><th>Capacity</th><th>Regs</th><th>Actions</th></tr></thead><tbody>';
  events.forEach(ev=>{
    html += `<tr>
      <td><a href="event-details.html?id=${ev.id}" style="color:var(--primary-2);text-decoration:none">${ev.title}</a></td>
      <td>${new Date(ev.date).toLocaleString()}</td>
      <td>${ev.venue}</td>
      <td>${ev.capacity}</td>
      <td>${ev.regs}</td>
      <td>
        <span class="admin-only"> <button class="ghost" onclick="editEvent(${ev.id})">Edit</button>
        <button class="ghost" onclick="confirmDelete(${ev.id})">Delete</button> </span>
      </td>
    </tr>`;
  });
  html += '</tbody></table>';
  container.innerHTML = html;
}

// edit/delete
function editEvent(id){
  const events = getEvents();
  const ev = events.find(e=> e.id==id);
  if(!ev) return showToast('Event not found');
  openModal('Edit Event', ev);
  // override saveEvent to update
  window.saveEvent = function(){ if(!isAdmin()){ alert('Only admins can create or update events.'); closeModal(); return; }
    ev.title = elq('#evTitle').value || ev.title;
    ev.date = elq('#evDate').value || ev.date;
    ev.venue = elq('#evVenue').value || ev.venue;
    ev.capacity = parseInt(elq('#evCapacity').value) || ev.capacity;
    ev.desc = elq('#evDesc').value || ev.desc;
    saveEvents(events);
    renderEventsTable();
    renderDashboard();
    closeModal();
    showToast('Event updated');
    setTimeout(()=> window.saveEvent = saveEvent, 200);
  }
}

function confirmDelete(id){
  if(confirm('Delete this event?')){ deleteEvent(id); showToast('Event deleted'); }
}
function deleteEvent(id){
  if(!isAdmin()){ alert("Only admins can delete events."); return; }
  let events = getEvents().filter(e=> e.id!=id);
  saveEvents(events);
  renderEventsTable(); renderDashboard();
}

// event details
function renderEventDetails(){
  const params = new URLSearchParams(location.search);
  const id = parseInt(params.get('id') || '');
  const ev = getEvents().find(e=> e.id===id) || getEvents()[0];
  if(!ev){ elq('#eventPanel').innerHTML = '<p>No event found</p>'; return; }
  elq('#evTitleHeader').textContent = ev.title;
  const panel = elq('#eventPanel');
  panel.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:start;gap:12px">
      <div style="flex:1">
        <h2 style="margin-bottom:6px">${ev.title}</h2>
        <div class="muted small">${new Date(ev.date).toLocaleString()} • ${ev.venue}</div>
        <p style="margin-top:12px">${ev.desc}</p>
        <div style="margin-top:12px;display:flex;gap:8px;align-items:center">
          <div class="badge ${ev.regs>=ev.capacity? 'up':'live'}">${ev.regs>=ev.capacity? 'Full':'Open'}</div>
          <div class="muted small">Capacity: ${ev.capacity}</div>
        </div>
      </div>
      <div style="min-width:200px">
        <div style="background:linear-gradient(180deg,#001b23,#032231);padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,0.03)">
          <div class="muted small">Register</div>
          <div style="margin-top:10px" class="form-row">
            <input id="regName" placeholder="Your name">
            <input id="regEmail" placeholder="Email">
          </div>
          <div style="margin-top:10px"><button class="btn" onclick="registerForEvent(${ev.id})">Register</button></div>
        </div>
      </div>
    </div>
  `;
}

// register
function registerForEvent(evId){
  const name = elq('#regName').value || 'Guest';
  const email = elq('#regEmail').value || '';
  const attendees = getAttendees();
  const events = getEvents();
  const ev = events.find(e=> e.id===evId);
  if(!ev) return showToast('Event not found');
  const id = Date.now();
  attendees.push({id,evId, name, email, checked:false, created:new Date().toISOString()});
  saveAttendees(attendees);
  ev.regs = (ev.regs||0) + 1;
  saveEvents(events);
  showToast('Registered successfully');
  renderEventDetails();
  renderDashboard();
}

// attendees
function initAttendeesPage(){
  const sel = elq('#evFilter');
  sel.innerHTML = '<option value="">All events</option>' + getEvents().map(e=>`<option value="${e.id}">${e.title}</option>`).join('');
  renderAttendeesTable();
  sel.addEventListener('change', renderAttendeesTable);
  elq('#exportBtn').addEventListener('click', exportAttendeesCSV);
}


function renderAttendeesTable(){
  const container = document.getElementById('attendeesTable');
  if(!container) return;
  const filter = document.getElementById('evFilter').value;
  const attendees = getAttendees().filter(a=> !filter || a.evId==parseInt(filter));
  let html = '<table class="table"><thead><tr><th>Name</th><th>Email</th><th>Event</th><th>Checked-in</th><th>When</th><th>Actions</th></tr></thead><tbody>';
  attendees.forEach(a=>{
    const ev = getEvents().find(e=> e.id==a.evId) || {title:'(deleted)'};
    html += `<tr>
      <td>${a.name}</td>
      <td>${a.email}</td>
      <td>${ev.title}</td>
      <td>${a.checked ? 'Yes' : 'No'}</td>
      <td>${new Date(a.created).toLocaleString()}</td>
      <td>
        <span class="admin-only"><button onclick="toggleCheck(${a.id})">${a.checked? 'Undo' : 'Check-in'}</button></span>
        <button class="ghost" onclick="removeAttendee(${a.id})">Delete</button>
      </td>
    </tr>`;
  });
  html += '</tbody></table>';
  container.innerHTML = html;
}


function toggleCheck(id){
  if(!isAdmin()){
    alert('Only administrators can mark check-in records.');
    return;
  }
  const attendees = getAttendees();
  const a = attendees.find(x=> x.id==id);
  if(!a) return;
  a.checked = !a.checked;
  saveAttendees(attendees);
  renderAttendeesTable();
  renderDashboard();
}

function removeAttendee(id){
  if(!confirm('Delete attendee?')) return;
  let attendees = getAttendees().filter(a=> a.id!=id);
  saveAttendees(attendees);
  renderAttendeesTable();
  renderDashboard();
}

function exportAttendeesCSV(){
  if(!isAdmin()){ alert("Only admins can export attendee CSV."); return; }
  const rows = getAttendees().map(a=>{
    const ev = getEvents().find(e=> e.id==a.evId) || {title:''};
    return [a.id, `"${a.name.replace(/"/g,'""')}"`, `"${a.email}"`, `"${ev.title}"`, a.checked ? 'Yes' : 'No', a.created].join(',');
  });
  const header = ['id','name','email','event','checked','created'].join(',');
  const csv = [header, ...rows].join('\n');
  const blob = new Blob([csv], {type:'text/csv'}); const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'attendees.csv'; a.click(); URL.revokeObjectURL(url);
}

// initializers for pages
document.addEventListener('DOMContentLoaded', ()=> {
  // add quick page navigation active link highlight
  elqa('.nav a').forEach(a=> { if(location.pathname.endsWith(a.getAttribute('href'))) a.classList.add('active'); });

  // attach dashboard render if element present
  if(elq('#eventsCount')) renderDashboard();
});


/* Theme controls */

// Theme toggle + accent picker
(function(){
  const themeToggle = document.getElementById('themeToggle');
  const accentPicker = document.getElementById('accentPicker');

  function setAccent(color){
    document.documentElement.style.setProperty('--accent', color);
    document.documentElement.style.setProperty('--primary', color);
    document.documentElement.style.setProperty('--primary-2', color);
    // update blob gradients quickly
    document.querySelectorAll('.blob.b1').forEach(b=> b.style.background = `linear-gradient(135deg, ${color}, #7c3aed)`);
  }

  function getStoredAccent(){ return localStorage.getItem('ev_accent') || '#06b6d4'; }
  function getStoredTheme(){ return localStorage.getItem('ev_theme') || 'dark'; }

  // initialize
  const storedAccent = getStoredAccent();
  if(accentPicker) { accentPicker.value = storedAccent; setAccent(storedAccent); }
  const theme = getStoredTheme();
  if(theme === 'light'){ document.documentElement.classList.add('light-theme'); if(themeToggle) themeToggle.textContent = '☀️'; }

  if(themeToggle){
    themeToggle.addEventListener('click', ()=>{
      const isLight = document.documentElement.classList.toggle('light-theme');
      themeToggle.textContent = isLight ? '☀️' : '🌙';
      localStorage.setItem('ev_theme', isLight ? 'light' : 'dark');
    });
  }
  if(accentPicker){
    accentPicker.addEventListener('input', (e)=>{
      const color = e.target.value;
      setAccent(color);
      localStorage.setItem('ev_accent', color);
    });
  }
})();


/* Chatbot widget behavior */

/* Chatbot widget behavior - improved init to ensure toggle works reliably */
(function(){
  function initChatbot(){
    // Elements
    function $$(s){ return document.querySelector(s); }
    const toggle = $$('#chatToggle');
    const panel = $$('#chatPanel');
    const closeBtn = $$('#chatClose');
    const sendBtn = $$('#chatSend');
    const input = $$('#chatInputField');
    const body = $$('#chatBody');

    if(!toggle || !panel || !sendBtn || !input || !body){
      // missing elements on page - skip initialization
      return;
    }

    // Ensure initial visibility states
    panel.style.display = 'none';
    toggle.style.display = 'inline-block';

    // Load history helpers
    const CHAT_KEY = 'ev_chat_history_v1';
    function loadHistory(){ try { return JSON.parse(localStorage.getItem(CHAT_KEY)||'[]'); } catch(e){ return []; } }
    function saveHistory(h){ localStorage.setItem(CHAT_KEY, JSON.stringify(h)); }

    function clearHistoryFromDOM(){ body.innerHTML = ''; }

    function appendMessage(text, sender='bot', save=true){
      const div = document.createElement('div');
      div.className = 'chatMessage ' + (sender==='user' ? 'userMsg' : 'botMsg');
      div.textContent = text;
      body.appendChild(div);
      if(save){
        const h = loadHistory();
        h.push({text, sender, ts: new Date().toISOString()});
        saveHistory(h);
      }
      body.scrollTop = body.scrollHeight;
    }

    function renderHistory(){
      clearHistoryFromDOM();
      const h = loadHistory();
      h.forEach(m => {
        const div = document.createElement('div');
        div.className = 'chatMessage ' + (m.sender==='user' ? 'userMsg' : 'botMsg');
        div.textContent = m.text;
        body.appendChild(div);
      });
      body.scrollTop = body.scrollHeight;
    }

    // simple keyword-based replies
    const FAQ = [
      {q:['register','registration','how to register','sign up'], a:"To register: open the event details page and fill the registration form on the right. You'll receive confirmation immediately."},
      {q:['check-in','checkin','check in','attend'], a:"On the event day, go to Attendees page and mark check-in, or show your registration ID at the entry for manual check-in."},
      {q:['payment','paid','ticket','price'], a:"This demo supports free tickets. For paid events, payment integration placeholder exists — contact admin to enable payments."},
      {q:['export','csv','download'], a:"Go to the Attendees page and click 'Export CSV' to download attendee list."},
      {q:['create event','new event','add event'], a:"Click Manage Events, then + New Event to create an event. Fill title, date, venue and capacity."},
      {q:['capacity','full','seats'], a:"Capacity is shown on the event card and event details. If registrations >= capacity, the event shows 'Full'."},
      {q:['where','venue','location','map'], a:"Venue is listed on the event details page. You can add exact map links in the event description."},
      {q:['help','support','question'], a:"I can help with registration, events, attendees, and exporting data. Try asking 'How to register?' or 'How to export attendees'."}
    ];

    function generateReply(msg){
      const t = (msg||'').toLowerCase();
      for(const f of FAQ){
        for(const k of f.q){
          if(t.includes(k)) return f.a;
        }
      }
      if(t.match(/when|date|time/)) return "Check the event details page for the exact date/time. Which event are you asking about?";
      if(t.length < 3) return "Could you please provide a bit more detail?";
      return "Sorry, I didn't understand that. You can ask about registration, checking-in, exporting CSV, or how to create events.";
    }

    // handlers
    function openPanel(){
      panel.style.display = 'block';
      toggle.style.display = 'none';
      renderHistory();
      input.focus();
    }
    function closePanel(){
      panel.style.display = 'none';
      toggle.style.display = 'inline-block';
      toggle.focus();
    }

    toggle.addEventListener('click', openPanel);
    closeBtn.addEventListener('click', closePanel);

    function sendMessage(){
      const v = input.value.trim();
      if(!v) return;
      appendMessage(v, 'user', true);
      input.value = '';
      // show typing indicator
      const typing = document.createElement('div');
      typing.className = 'chatMessage botMsg';
      typing.textContent = '...';
      body.appendChild(typing);
      body.scrollTop = body.scrollHeight;
      setTimeout(()=>{
        // remove typing indicator
        if(typing && typing.parentNode) typing.parentNode.removeChild(typing);
        const reply = generateReply(v);
        appendMessage(reply, 'bot', true);
      }, 600 + Math.random()*700);
    }

    sendBtn.addEventListener('click', sendMessage);
    input.addEventListener('keydown', (e)=> { if(e.key === 'Enter') sendMessage(); });

    // allow clicking outside panel to close (on backdrop click)
    document.addEventListener('click', function(e){
      // if click occurs outside the panel and not on toggle, close the panel (only when panel is open)
      if(panel.style.display === 'block'){
        const withinPanel = panel.contains(e.target);
        const isToggle = toggle.contains(e.target);
        if(!withinPanel && !isToggle){
          closePanel();
        }
      }
    });

    // expose global helpers
    window.evChat = {
      ask: function(text){
        openPanel();
        setTimeout(()=> {
          appendMessage(text, 'user', true);
          setTimeout(()=> appendMessage(generateReply(text), 'bot', true), 600);
        }, 100);
      },
      clearHistory: function(){ localStorage.removeItem(CHAT_KEY); renderHistory(); }
    };
  } // initChatbot

  // wait for DOM ready
  if(document.readyState === 'complete' || document.readyState === 'interactive'){
    setTimeout(initChatbot, 10);
  } else {
    document.addEventListener('DOMContentLoaded', initChatbot);
  }
})();



// Users management (admin only)
function initUsersPage(){
  if(!isAdmin()){ document.getElementById('usersTable').innerHTML = '<p class=\"muted\">Access denied. Only administrators can view this page.</p>'; return; }
  renderUsersTable();
  document.getElementById('newUserBtn').addEventListener('click', ()=> {
    openUserModal('Create User');
  });
  document.getElementById('userModalBackdrop').addEventListener('click', (e)=> { if(e.target===document.getElementById('userModalBackdrop')) closeUserModal(); });
}

function renderUsersTable(){
  const container = document.getElementById('usersTable');
  const users = getUsers();
  let html = '<table class=\"table\"><thead><tr><th>Name</th><th>Role</th><th>Actions</th></tr></thead><tbody>';
  users.forEach(u=>{
    html += `<tr><td>${u.name}</td><td>${u.role}</td><td>`;
    html += `<button class="ghost" onclick="editUser(${u.id})">Edit</button>`;
    if(u.role !== 'admin') html += ` <button class="ghost" onclick="deleteUser(${u.id})">Delete</button>`;
    html += `</td></tr>`;
  });
  html += '</tbody></table>';
  container.innerHTML = html;
}

function openUserModal(title, data){
  document.getElementById('userModalBackdrop').style.display='flex';
  document.getElementById('userModalTitle').textContent = title || 'Create User';
  document.getElementById('userName').value = data?.name || '';
  document.getElementById('userRole').value = data?.role || 'student';
  // default save
  window.saveUser = function(){
    if(!isAdmin()){ alert('Only admins can create users.'); closeUserModal(); return; }
    const name = document.getElementById('userName').value || 'Unnamed';
    const role = document.getElementById('userRole').value || 'student';
    const users = getUsers();
    const id = Date.now();
    users.push({id,name,role});
    saveUsers(users);
    closeUserModal(); renderUsersTable();
    showToast('User created');
  }
}

function closeUserModal(){ document.getElementById('userModalBackdrop').style.display='none'; }
function editUser(id){
  const users = getUsers();
  const u = users.find(x=> x.id==id);
  if(!u) return alert('User not found');
  document.getElementById('userModalBackdrop').style.display='flex';
  document.getElementById('userModalTitle').textContent = 'Edit User';
  document.getElementById('userName').value = u.name;
  document.getElementById('userRole').value = u.role;
  window.saveUser = function(){
    if(!isAdmin()){ alert('Only admins can edit users.'); closeUserModal(); return; }
    u.name = document.getElementById('userName').value || u.name;
    u.role = document.getElementById('userRole').value || u.role;
    saveUsers(users);
    closeUserModal(); renderUsersTable();
    showToast('User updated');
  }
}

function deleteUser(id){
  if(!confirm('Delete user?')) return;
  let users = getUsers().filter(u=> u.id!=id);
  saveUsers(users);
  renderUsersTable();
  showToast('User deleted');
}


// Overridden validated registerForEvent function
function registerForEvent(evId){
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();

  // Validate name
  if (!name || name.length < 3) {
    alert('Please enter your full name (at least 3 characters).');
    return;
  }

  // Validate email format
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email)) {
    alert('Please enter a valid email address (example: you@example.com).');
    return;
  }

  const attendees = getAttendees();
  const events = getEvents();
  const ev = events.find(e => e.id === evId);
  if (!ev) {
    alert('Event not found.');
    return;
  }

  // Check duplicate registration
  const alreadyRegistered = attendees.some(a => a.email === email && a.evId === evId);
  if (alreadyRegistered) {
    alert('This email is already registered for this event.');
    return;
  }

  const id = Date.now();
  attendees.push({ id, evId, name, email, checked: false, created: new Date().toISOString() });
  saveAttendees(attendees);
  ev.regs = (ev.regs || 0) + 1;
  saveEvents(events);

  alert('🎉 Registration successful! You are now registered for this event.');
  renderEventDetails();
  renderDashboard();
}




/* --- Security override: ensure only admins can delete records --- */

// Render attendees table (admin-only actions hidden for non-admins)
function renderAttendeesTable(){
  const container = document.getElementById('attendeesTable');
  if(!container) return;
  const filter = document.getElementById('evFilter') ? document.getElementById('evFilter').value : '';
  const attendees = getAttendees().filter(a=> !filter || a.evId==parseInt(filter));
  let html = '<table class="table"><thead><tr><th>Name</th><th>Email</th><th>Event</th><th>Checked-in</th><th>When</th><th>Actions</th></tr></thead><tbody>';
  attendees.forEach(a=>{
    const ev = getEvents().find(e=> e.id==a.evId) || {title:'(deleted)'};
    html += `<tr>
      <td>${a.name}</td>
      <td>${a.email}</td>
      <td>${ev.title}</td>
      <td>${a.checked ? 'Yes' : 'No'}</td>
      <td>${new Date(a.created).toLocaleString()}</td>
      <td>
        ${ isAdmin() ? `<button class="ghost" onclick="toggleCheck(${a.id})">${a.checked? 'Undo' : 'Check-in'}</button>` : '' }
        ${ isAdmin() ? `<button class="ghost" onclick="removeAttendee(${a.id})">Delete</button>` : '' }
      </td>
    </tr>`;
  });
  html += '</tbody></table>';
  container.innerHTML = html;
}

// removeAttendee now requires admin
function removeAttendee(id){
  if(!isAdmin()){
    alert('Only administrators can delete attendee records.');
    return;
  }
  if(!confirm('Delete attendee?')) return;
  let attendees = getAttendees().filter(a=> a.id!=id);
  saveAttendees(attendees);
  renderAttendeesTable();
  renderDashboard();
}
