const API = '/api';

// ---------- Helpers ----------
function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function toast(message, isError = false) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.toggle('error', isError);
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2200);
}

// "5 minutes ago" jaisa waqt (database UTC me save karta hai)
function timeAgo(str) {
  const d = new Date(str.replace(' ', 'T') + 'Z');
  const sec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (sec < 60) return 'just now';
  if (sec < 3600) return Math.floor(sec / 60) + ' min ago';
  if (sec < 86400) return Math.floor(sec / 3600) + ' hr ago';
  if (sec < 604800) return Math.floor(sec / 86400) + ' day' + (sec >= 172800 ? 's' : '') + ' ago';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Rangeen gol avatar (naam ka pehla harf)
function avatar(user, size = 44) {
  const letter = escapeHtml((user.name || '?').trim().charAt(0));
  const color = escapeHtml(user.avatar_color || '#6366f1');
  return `<span class="avatar" style="width:${size}px;height:${size}px;background:${color};font-size:${Math.round(size * 0.42)}px">${letter}</span>`;
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (Auth.token) headers.Authorization = `Bearer ${Auth.token}`;

  const res = await fetch(API + path, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && Auth.token) {
    Auth.logout();
    throw new Error('Session expired, please login again');
  }
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

// ---------- Auth ----------
const Auth = {
  get token() { return localStorage.getItem('token'); },
  get user() {
    try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
  },
  save(data) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
  },
  updateUser(user) {
    localStorage.setItem('user', JSON.stringify(user));
  },
  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    location.href = '/login.html';
  },
  // Protected pages ke liye: login na ho to login page par bhej deta hai
  require() {
    if (!this.token || !this.user) {
      location.href = '/login.html';
      return false;
    }
    return true;
  },
};

// ---------- Navbar ----------
function renderNav() {
  const nav = document.getElementById('navbar');
  if (!nav) return;

  const user = Auth.user;
  const path = location.pathname;
  const cls = (p) => (path === p ? 'active' : '');

  nav.innerHTML = `
    <div class="navbar-inner">
      <a href="/" class="logo">Vibely</a>
      <div class="nav-links">
        ${user
          ? `<a href="/" class="${cls('/') || cls('/index.html')}">Home</a>
             <a href="/search.html" class="${cls('/search.html')}">Find People</a>
             <a href="/profile.html?u=${encodeURIComponent(user.username)}" class="${cls('/profile.html')}">Profile</a>
             <button class="link-btn" id="logoutBtn">Logout</button>`
          : `<a href="/login.html" class="${cls('/login.html')}">Login</a>
             <a href="/register.html" class="${cls('/register.html')}">Register</a>`}
      </div>
    </div>`;

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', () => Auth.logout());
}

document.addEventListener('DOMContentLoaded', renderNav);