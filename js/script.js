/* ============================================================
   FORGE FITNESS — Main JavaScript
   Modular, well-commented, LocalStorage-based
   ============================================================ */

'use strict';

/* ============================================================
   SECTION 1: APP STATE & CONSTANTS
   ============================================================ */

const APP = {
  ADMIN_USER: 'admin',
  ADMIN_PASS: 'forge2024',
  PLANS: {
    monthly:   { name: 'Monthly',   price: 1499,  duration: 30  },
    quarterly: { name: 'Quarterly', price: 3999,  duration: 90  },
    yearly:    { name: 'Yearly',    price: 11999, duration: 365 }
  },
  TRAINERS: [
    { id: 't1', name: 'Arjun Sharma',  specialty: 'Strength & Powerlifting' },
    { id: 't2', name: 'Priya Nair',    specialty: 'HIIT & Cardio'           },
    { id: 't3', name: 'Karan Mehta',   specialty: 'Yoga & Flexibility'      },
    { id: 't4', name: 'Sneha Reddy',   specialty: 'Personal Training'       }
  ],
  SLOTS: [
    { id: 's1', label: '5:00 AM – 7:00 AM',  period: 'Morning' },
    { id: 's2', label: '7:00 AM – 9:00 AM',  period: 'Morning' },
    { id: 's3', label: '6:00 PM – 8:00 PM',  period: 'Evening' },
    { id: 's4', label: '8:00 PM – 10:00 PM', period: 'Evening' }
  ]
};

/* ============================================================
   SECTION 2: LOCAL STORAGE HELPERS
   ============================================================ */

const DB = {
  /** Get item from localStorage, parsed as JSON */
  get: (key) => {
    try { return JSON.parse(localStorage.getItem('forge_' + key)); }
    catch { return null; }
  },
  /** Set item in localStorage as JSON */
  set: (key, value) => {
    try { localStorage.setItem('forge_' + key, JSON.stringify(value)); }
    catch (e) { console.warn('Storage error:', e); }
  },
  /** Remove item from localStorage */
  remove: (key) => localStorage.removeItem('forge_' + key),

  // --- Specific accessors ---
  getMembers:  () => DB.get('members')  || [],
  setMembers:  (m) => DB.set('members', m),
  getBookings: () => DB.get('bookings') || [],
  setBookings: (b) => DB.set('bookings', b),
  getSession:  () => DB.get('session'),
  setSession:  (s) => DB.set('session', s),
  clearSession:() => DB.remove('session'),
};

/* Seed some demo members if none exist */
function seedDemoData() {
  if (DB.getMembers().length > 0) return;
  const today = new Date();
  const fmt = (d) => d.toISOString().split('T')[0];

  const demo = [
    { id: 'm1', name: 'Rahul Verma',    phone: '9876543210', email: 'rahul@example.com', plan: 'yearly',    joinDate: fmt(new Date(today - 300*864e5)), lastPaid: fmt(new Date(today - 5*864e5)),  status: 'paid',   dueAmount: 0     },
    { id: 'm2', name: 'Kavita Singh',   phone: '9123456789', email: 'kavita@example.com', plan: 'monthly',   joinDate: fmt(new Date(today - 45*864e5)),  lastPaid: fmt(new Date(today - 35*864e5)), status: 'unpaid', dueAmount: 1499  },
    { id: 'm3', name: 'Aditya Kumar',   phone: '9988776655', email: 'aditya@example.com', plan: 'quarterly', joinDate: fmt(new Date(today - 120*864e5)), lastPaid: fmt(new Date(today - 10*864e5)), status: 'paid',   dueAmount: 0     },
    { id: 'm4', name: 'Pooja Iyer',     phone: '9345678901', email: 'pooja@example.com',  plan: 'monthly',   joinDate: fmt(new Date(today - 70*864e5)),  lastPaid: fmt(new Date(today - 42*864e5)), status: 'unpaid', dueAmount: 2998  },
    { id: 'm5', name: 'Sanjay Patel',   phone: '9654321098', email: 'sanjay@example.com', plan: 'yearly',    joinDate: fmt(new Date(today - 200*864e5)), lastPaid: fmt(new Date(today - 20*864e5)), status: 'paid',   dueAmount: 0     },
    { id: 'm6', name: 'Neha Sharma',    phone: '9012345678', email: 'neha@example.com',   plan: 'quarterly', joinDate: fmt(new Date(today - 30*864e5)),  lastPaid: fmt(new Date(today - 95*864e5)), status: 'unpaid', dueAmount: 3999  },
    { id: 'm7', name: 'Vikas Gupta',    phone: '9765432100', email: 'vikas@example.com',  plan: 'monthly',   joinDate: fmt(new Date(today - 15*864e5)),  lastPaid: fmt(new Date(today - 2*864e5)),  status: 'paid',   dueAmount: 0     },
  ];

  // Seed a user account for each member
  const users = demo.map(m => ({
    username: m.name.split(' ')[0].toLowerCase(),
    password: 'forge123',
    memberId: m.id
  }));
  DB.setMembers(demo);
  DB.set('users', users);
}

/* ============================================================
   SECTION 3: AUTH SYSTEM
   ============================================================ */

const Auth = {
  /** Check if currently logged in */
  isLoggedIn: () => !!DB.getSession(),

  /** Get current session */
  getSession: () => DB.getSession(),

  /** Require login; redirect if not logged in */
  requireLogin: (role) => {
    const s = DB.getSession();
    if (!s) { window.location.href = 'login.html'; return false; }
    if (role && s.role !== role) {
      window.location.href = s.role === 'admin' ? 'dashboard.html' : 'booking.html';
      return false;
    }
    return true;
  },

  /** Admin login */
  loginAdmin: (user, pass) => {
    if (user === APP.ADMIN_USER && pass === APP.ADMIN_PASS) {
      DB.setSession({ role: 'admin', username: 'Admin', loginTime: Date.now() });
      return { success: true };
    }
    return { success: false, msg: 'Invalid admin credentials' };
  },

  /** User login */
  loginUser: (user, pass) => {
    const users = DB.get('users') || [];
    const found = users.find(u => u.username === user && u.password === pass);
    if (found) {
      const member = DB.getMembers().find(m => m.id === found.memberId);
      DB.setSession({ role: 'user', username: found.username, memberId: found.memberId, name: member?.name || found.username, loginTime: Date.now() });
      return { success: true };
    }
    return { success: false, msg: 'Invalid username or password' };
  },

  /** Logout */
  logout: () => {
    DB.clearSession();
    window.location.href = 'login.html';
  }
};

/* ============================================================
   SECTION 4: MEMBER MANAGEMENT (Admin)
   ============================================================ */

const Members = {
  /** Generate unique ID */
  genId: () => 'm' + Date.now(),

  /** Get all members */
  getAll: () => DB.getMembers(),

  /** Get member by ID */
  getById: (id) => DB.getMembers().find(m => m.id === id),

  /** Add new member */
  add: (data) => {
    const members = DB.getMembers();
    const member = {
      id: Members.genId(),
      name: data.name.trim(),
      phone: data.phone.trim(),
      email: data.email.trim(),
      plan: data.plan,
      joinDate: data.joinDate || new Date().toISOString().split('T')[0],
      lastPaid: data.lastPaid || new Date().toISOString().split('T')[0],
      status: data.status || 'unpaid',
      dueAmount: Number(data.dueAmount) || APP.PLANS[data.plan]?.price || 0
    };
    members.push(member);
    DB.setMembers(members);

    // Create user login for the new member
    const users = DB.get('users') || [];
    users.push({
      username: data.name.split(' ')[0].toLowerCase() + Math.floor(Math.random()*100),
      password: 'forge123',
      memberId: member.id
    });
    DB.set('users', users);
    return member;
  },

  /** Update member */
  update: (id, data) => {
    const members = DB.getMembers().map(m => m.id === id ? { ...m, ...data } : m);
    DB.setMembers(members);
  },

  /** Delete member */
  delete: (id) => {
    const members = DB.getMembers().filter(m => m.id !== id);
    DB.setMembers(members);
    // Also remove user account
    const users = (DB.get('users') || []).filter(u => u.memberId !== id);
    DB.set('users', users);
  },

  /** Toggle payment status */
  toggleStatus: (id) => {
    const members = DB.getMembers().map(m => {
      if (m.id !== id) return m;
      const paid = m.status !== 'paid';
      return {
        ...m,
        status: paid ? 'paid' : 'unpaid',
        dueAmount: paid ? 0 : APP.PLANS[m.plan]?.price || 0,
        lastPaid: paid ? new Date().toISOString().split('T')[0] : m.lastPaid
      };
    });
    DB.setMembers(members);
  },

  /** Search members by name/phone/email */
  search: (query, status = 'all') => {
    const q = query.toLowerCase();
    return DB.getMembers().filter(m => {
      const matchQ = !q || m.name.toLowerCase().includes(q) || m.phone.includes(q) || m.email.toLowerCase().includes(q);
      const matchS = status === 'all' || m.status === status;
      return matchQ && matchS;
    });
  },

  /** Get stats */
  stats: () => {
    const all = DB.getMembers();
    const paid = all.filter(m => m.status === 'paid');
    const unpaid = all.filter(m => m.status === 'unpaid');
    const totalDue = unpaid.reduce((s, m) => s + (m.dueAmount || 0), 0);
    return { total: all.length, paid: paid.length, unpaid: unpaid.length, totalDue };
  },

  /** Check if payment is overdue (> plan duration since last paid) */
  isOverdue: (member) => {
    if (member.status === 'paid') return false;
    const lastPaid = new Date(member.lastPaid);
    const duration = APP.PLANS[member.plan]?.duration || 30;
    const dueDate = new Date(lastPaid.getTime() + duration * 864e5);
    return new Date() > dueDate;
  }
};

/* ============================================================
   SECTION 5: BOOKING SYSTEM
   ============================================================ */

const Bookings = {
  /** Add a booking */
  add: (data) => {
    const bookings = DB.getBookings();
    const booking = {
      id: 'b' + Date.now(),
      memberId: data.memberId,
      slot: data.slot,
      trainer: data.trainer,
      plan: data.plan,
      date: new Date().toISOString().split('T')[0],
      createdAt: Date.now()
    };
    bookings.push(booking);
    DB.setBookings(bookings);
    return booking;
  },

  /** Get bookings for a member */
  getForMember: (memberId) => DB.getBookings().filter(b => b.memberId === memberId),

  /** Get latest booking for member */
  getLatest: (memberId) => {
    const bs = Bookings.getForMember(memberId);
    return bs.sort((a, b) => b.createdAt - a.createdAt)[0] || null;
  },

  /** Check if slot is taken for today */
  isSlotTaken: (slotId) => {
    const today = new Date().toISOString().split('T')[0];
    return DB.getBookings().some(b => b.slot === slotId && b.date === today);
  }
};

/* ============================================================
   SECTION 6: UI HELPERS
   ============================================================ */

const UI = {
  /** Show a toast notification */
  toast: (msg, type = 'info') => {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }
    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${icons[type] || '•'}</span><span>${msg}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = 'slideOut 0.3s ease forwards';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  },

  /** Show/hide modal */
  modal: (id, show) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (show) { el.classList.remove('hidden'); document.body.style.overflow = 'hidden'; }
    else       { el.classList.add('hidden');    document.body.style.overflow = ''; }
  },

  /** Format currency (INR) */
  formatCurrency: (amount) => '₹' + Number(amount).toLocaleString('en-IN'),

  /** Format date */
  formatDate: (str) => {
    if (!str) return '—';
    return new Date(str).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  },

  /** Validate a form; returns true if valid, adds error messages */
  validateForm: (fields) => {
    let valid = true;
    fields.forEach(({ id, rules, msgId }) => {
      const el = document.getElementById(id);
      const msg = document.getElementById(msgId);
      if (!el) return;
      const val = el.value.trim();
      let err = '';

      if (rules.required && !val) err = 'This field is required.';
      else if (rules.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) err = 'Invalid email address.';
      else if (rules.phone && !/^\d{10}$/.test(val)) err = 'Enter a valid 10-digit phone number.';
      else if (rules.min && val.length < rules.min) err = `Minimum ${rules.min} characters required.`;

      if (msg) msg.textContent = err;
      if (err) valid = false;
    });
    return valid;
  },

  /** Animate count-up for stat numbers */
  countUp: (el, target, duration = 1000) => {
    let start = 0;
    const step = target / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { el.textContent = target; clearInterval(timer); return; }
      el.textContent = Math.floor(start);
    }, 16);
  },

  /** Setup scroll reveal */
  initReveal: () => {
    const els = document.querySelectorAll('.reveal');
    if (!els.length) return;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
    }, { threshold: 0.1 });
    els.forEach(el => obs.observe(el));
  }
};

/* ============================================================
   SECTION 7: NAVBAR (Landing Page)
   ============================================================ */

function initNavbar() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;

  // Scroll effect
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 60);
  });

  // Mobile menu
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobile-menu');
  const mobileClose = document.getElementById('mobile-menu-close');
  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', () => mobileMenu.classList.remove('hidden'));
    mobileClose?.addEventListener('click', () => mobileMenu.classList.add('hidden'));
    mobileMenu.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => mobileMenu.classList.add('hidden'));
    });
  }
}

/* ============================================================
   SECTION 8: LOGIN PAGE
   ============================================================ */

function initLoginPage() {
  const page = document.getElementById('login-page');
  if (!page) return;

  // If already logged in, redirect
  const session = DB.getSession();
  if (session) {
    window.location.href = session.role === 'admin' ? 'dashboard.html' : 'booking.html';
    return;
  }

  // Tab switching
  const tabs = document.querySelectorAll('.login-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const role = tab.dataset.role;
      document.getElementById('admin-form-wrap')?.classList.toggle('hidden', role !== 'admin');
      document.getElementById('user-form-wrap')?.classList.toggle('hidden',  role !== 'user');
    });
  });

  // Admin login form
  const adminForm = document.getElementById('admin-form');
  adminForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = UI.validateForm([
      { id: 'admin-user', rules: { required: true }, msgId: 'admin-user-err' },
      { id: 'admin-pass', rules: { required: true, min: 4 }, msgId: 'admin-pass-err' }
    ]);
    if (!ok) return;
    const res = Auth.loginAdmin(document.getElementById('admin-user').value, document.getElementById('admin-pass').value);
    if (res.success) {
      UI.toast('Welcome back, Admin!', 'success');
      setTimeout(() => { window.location.href = 'dashboard.html'; }, 800);
    } else {
      UI.toast(res.msg, 'error');
    }
  });

  // User login form
  const userForm = document.getElementById('user-form');
  userForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = UI.validateForm([
      { id: 'user-username', rules: { required: true }, msgId: 'user-user-err' },
      { id: 'user-pass',     rules: { required: true }, msgId: 'user-pass-err'  }
    ]);
    if (!ok) return;
    const res = Auth.loginUser(document.getElementById('user-username').value, document.getElementById('user-pass').value);
    if (res.success) {
      UI.toast('Welcome back!', 'success');
      setTimeout(() => { window.location.href = 'booking.html'; }, 800);
    } else {
      UI.toast(res.msg, 'error');
    }
  });
}

/* ============================================================
   SECTION 9: ADMIN DASHBOARD
   ============================================================ */

let currentEditId = null;
let searchTimer = null;

function initDashboard() {
  if (!document.getElementById('dashboard-page')) return;
  if (!Auth.requireLogin('admin')) return;

  // Set admin name
  const session = Auth.getSession();
  document.querySelectorAll('.sidebar-user-name').forEach(el => el.textContent = session.username);

  // Sidebar navigation
  document.querySelectorAll('.sidebar-link[data-panel]').forEach(link => {
    link.addEventListener('click', () => {
      document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
      document.querySelectorAll('.dash-panel').forEach(p => p.classList.remove('active'));
      link.classList.add('active');
      const panel = document.getElementById('panel-' + link.dataset.panel);
      if (panel) panel.classList.add('active');
    });
  });

  // Logout
  document.getElementById('logout-btn')?.addEventListener('click', Auth.logout);

  // Initialize stats and tables
  refreshStats();
  renderMembersTable();
  renderDueTable();
  checkOverdueAlerts();

  // Search
  const searchInput = document.getElementById('member-search');
  const statusFilter = document.getElementById('status-filter');
  const onFilter = () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => renderMembersTable(searchInput?.value, statusFilter?.value), 300);
  };
  searchInput?.addEventListener('input', onFilter);
  statusFilter?.addEventListener('change', onFilter);

  // Add member modal
  document.getElementById('add-member-btn')?.addEventListener('click', () => {
    currentEditId = null;
    document.getElementById('member-form')?.reset();
    document.getElementById('modal-title').textContent = 'ADD MEMBER';
    UI.modal('member-modal', true);
  });
  document.getElementById('modal-close')?.addEventListener('click', () => UI.modal('member-modal', false));
  document.getElementById('member-form')?.addEventListener('submit', handleMemberFormSubmit);
}

/** Refresh all stats cards */
function refreshStats() {
  const stats = Members.stats();
  animateStat('stat-total',  stats.total);
  animateStat('stat-paid',   stats.paid);
  animateStat('stat-unpaid', stats.unpaid);
  const dueEl = document.getElementById('stat-due');
  if (dueEl) dueEl.textContent = UI.formatCurrency(stats.totalDue);
}

function animateStat(id, val) {
  const el = document.getElementById(id);
  if (el) UI.countUp(el, val);
}

/** Render members table */
function renderMembersTable(query = '', status = 'all') {
  const tbody = document.getElementById('members-tbody');
  if (!tbody) return;
  const members = Members.search(query, status);

  if (!members.length) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:40px;color:var(--text-muted)">No members found</td></tr>`;
    return;
  }

  tbody.innerHTML = members.map(m => {
    const overdue = Members.isOverdue(m);
    const plan = APP.PLANS[m.plan];
    return `
    <tr class="${overdue ? 'overdue-row' : ''}">
      <td>
        <div style="display:flex;align-items:center;gap:10px">
          <div style="width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,var(--gold-dim),var(--gold));display:flex;align-items:center;justify-content:center;font-family:var(--font-display);font-size:0.9rem;color:#000;flex-shrink:0">${m.name.charAt(0)}</div>
          <div>
            <div style="font-weight:600;font-size:0.9rem">${m.name}</div>
            <div style="font-size:0.78rem;color:var(--text-muted)">${m.email}</div>
          </div>
        </div>
      </td>
      <td style="font-family:var(--font-mono);font-size:0.85rem">${m.phone}</td>
      <td><span class="badge badge-gold">${plan?.name || m.plan}</span></td>
      <td>${UI.formatDate(m.lastPaid)}</td>
      <td><span class="badge badge-${m.status}">${m.status.toUpperCase()}</span> ${overdue ? '<span title="Overdue" style="color:var(--red);margin-left:4px">⚠️</span>' : ''}</td>
      <td class="due-amount ${overdue ? 'overdue' : ''}">${m.dueAmount > 0 ? UI.formatCurrency(m.dueAmount) : '—'}</td>
      <td>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn btn-sm btn-ghost" onclick="editMember('${m.id}')">✏️ Edit</button>
          <button class="btn btn-sm ${m.status === 'paid' ? 'btn-danger' : 'btn-success'}" onclick="togglePay('${m.id}')">${m.status === 'paid' ? 'Mark Unpaid' : '✅ Mark Paid'}</button>
          <button class="btn btn-sm btn-danger" onclick="deleteMember('${m.id}')">🗑</button>
        </div>
      </td>
    </tr>`;
  }).join('');
}

/** Render due/overdue table */
function renderDueTable() {
  const tbody = document.getElementById('due-tbody');
  if (!tbody) return;
  const members = Members.getAll().filter(m => m.status === 'unpaid');

  if (!members.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:40px;color:var(--text-muted)">🎉 No pending dues!</td></tr>`;
    return;
  }

  tbody.innerHTML = members.map(m => {
    const overdue = Members.isOverdue(m);
    const plan = APP.PLANS[m.plan];
    return `
    <tr class="${overdue ? 'overdue-row' : ''}">
      <td>
        <div style="font-weight:600;font-size:0.9rem">${m.name} ${overdue ? '<span style="color:var(--red)">⚠️ OVERDUE</span>' : ''}</div>
      </td>
      <td style="font-family:var(--font-mono);font-size:0.85rem">${m.phone}</td>
      <td><span class="badge badge-gold">${plan?.name || m.plan}</span></td>
      <td>${UI.formatDate(m.lastPaid)}</td>
      <td class="due-amount ${overdue ? 'overdue' : ''}">${UI.formatCurrency(m.dueAmount)}</td>
      <td>
        <button class="btn btn-sm btn-success" onclick="togglePay('${m.id}')">✅ Collect</button>
      </td>
    </tr>`;
  }).join('');
}

/** Show alert if overdue members exist */
function checkOverdueAlerts() {
  const overdueCount = Members.getAll().filter(m => Members.isOverdue(m)).length;
  const banner = document.getElementById('overdue-banner');
  if (banner) {
    if (overdueCount > 0) {
      banner.textContent = `⚠️  ${overdueCount} member${overdueCount > 1 ? 's have' : ' has'} overdue payments. Please follow up immediately.`;
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }
  }

  // Notification badge
  const badge = document.getElementById('notif-badge');
  if (badge) {
    const unpaid = Members.stats().unpaid;
    badge.textContent = unpaid;
    badge.classList.toggle('hidden', unpaid === 0);
  }
}

/** Handle member form (add/edit) */
function handleMemberFormSubmit(e) {
  e.preventDefault();
  const valid = UI.validateForm([
    { id: 'f-name',  rules: { required: true, min: 2 }, msgId: 'f-name-err'  },
    { id: 'f-phone', rules: { required: true, phone: true }, msgId: 'f-phone-err' },
    { id: 'f-email', rules: { required: true, email: true }, msgId: 'f-email-err' },
    { id: 'f-plan',  rules: { required: true }, msgId: 'f-plan-err'  }
  ]);
  if (!valid) return;

  const data = {
    name:      document.getElementById('f-name').value,
    phone:     document.getElementById('f-phone').value,
    email:     document.getElementById('f-email').value,
    plan:      document.getElementById('f-plan').value,
    joinDate:  document.getElementById('f-join').value,
    lastPaid:  document.getElementById('f-lastpaid').value,
    status:    document.getElementById('f-status').value,
    dueAmount: document.getElementById('f-due').value
  };

  if (currentEditId) {
    Members.update(currentEditId, data);
    UI.toast('Member updated successfully!', 'success');
  } else {
    Members.add(data);
    UI.toast('Member added successfully!', 'success');
  }

  UI.modal('member-modal', false);
  refreshStats();
  renderMembersTable();
  renderDueTable();
  checkOverdueAlerts();
}

/** Fill modal for editing */
window.editMember = function(id) {
  const m = Members.getById(id);
  if (!m) return;
  currentEditId = id;
  document.getElementById('modal-title').textContent = 'EDIT MEMBER';
  document.getElementById('f-name').value     = m.name;
  document.getElementById('f-phone').value    = m.phone;
  document.getElementById('f-email').value    = m.email;
  document.getElementById('f-plan').value     = m.plan;
  document.getElementById('f-join').value     = m.joinDate;
  document.getElementById('f-lastpaid').value = m.lastPaid;
  document.getElementById('f-status').value   = m.status;
  document.getElementById('f-due').value      = m.dueAmount;
  UI.modal('member-modal', true);
};

/** Toggle payment status */
window.togglePay = function(id) {
  Members.toggleStatus(id);
  const m = Members.getById(id);
  UI.toast(m.status === 'paid' ? '✅ Payment marked as paid!' : 'Marked as unpaid', m.status === 'paid' ? 'success' : 'info');
  refreshStats();
  renderMembersTable(document.getElementById('member-search')?.value, document.getElementById('status-filter')?.value);
  renderDueTable();
  checkOverdueAlerts();
};

/** Delete member with confirm */
window.deleteMember = function(id) {
  const m = Members.getById(id);
  if (!confirm(`Delete member "${m?.name}"? This cannot be undone.`)) return;
  Members.delete(id);
  UI.toast('Member deleted.', 'info');
  refreshStats();
  renderMembersTable();
  renderDueTable();
  checkOverdueAlerts();
};

/* ── Plan price auto-fill ── */
function initPlanAutofill() {
  const planSel = document.getElementById('f-plan');
  const dueInput = document.getElementById('f-due');
  planSel?.addEventListener('change', () => {
    if (!currentEditId && dueInput) {
      dueInput.value = APP.PLANS[planSel.value]?.price || '';
    }
  });
}

/* ============================================================
   SECTION 10: BOOKING PAGE
   ============================================================ */

function initBookingPage() {
  if (!document.getElementById('booking-page')) return;
  if (!Auth.requireLogin('user')) return;

  const session = Auth.getSession();
  const member = Members.getById(session.memberId);

  if (!member) {
    UI.toast('Member data not found. Please contact admin.', 'error');
    return;
  }

  // Populate profile
  document.getElementById('profile-name').textContent     = member.name;
  document.getElementById('profile-avatar').textContent   = member.name.charAt(0);
  document.getElementById('profile-plan').textContent     = APP.PLANS[member.plan]?.name + ' Plan' || member.plan;
  document.getElementById('profile-status').textContent   = member.status.toUpperCase();
  document.getElementById('profile-status').className     = 'badge badge-' + member.status;
  document.getElementById('profile-joined').textContent   = 'Joined ' + UI.formatDate(member.joinDate);

  // Payment status bar
  renderPaymentStatus(member);

  // Latest booking
  renderLatestBooking(session.memberId);

  // Slots
  renderSlots();

  // Trainers
  renderTrainers();

  // Plan selection
  renderPlanOptions(member.plan);

  // Summary update
  updateSummary();

  // Submit booking
  document.getElementById('book-btn')?.addEventListener('click', submitBooking);

  // Sidebar logout
  document.getElementById('logout-btn')?.addEventListener('click', Auth.logout);

  // Sidebar user info
  document.querySelectorAll('.sidebar-user-name').forEach(el => el.textContent = member.name);
}

function renderPaymentStatus(member) {
  const bar = document.getElementById('payment-status-bar');
  if (!bar) return;
  if (member.status === 'paid') {
    bar.className = 'payment-status-bar paid';
    bar.innerHTML = `<span style="font-size:1.5rem">✅</span><div><div style="font-weight:700;color:var(--green)">Payment Up to Date</div><div style="font-size:0.85rem;color:var(--text-muted)">Last payment: ${UI.formatDate(member.lastPaid)}</div></div>`;
  } else {
    bar.className = 'payment-status-bar unpaid';
    bar.innerHTML = `<span style="font-size:1.5rem">⚠️</span><div><div style="font-weight:700;color:var(--red)">Payment Pending — ${UI.formatCurrency(member.dueAmount)} Due</div><div style="font-size:0.85rem;color:var(--text-muted)">Last payment: ${UI.formatDate(member.lastPaid)} · Please contact the front desk</div></div>`;
  }
}

function renderLatestBooking(memberId) {
  const latest = Bookings.getLatest(memberId);
  const wrap = document.getElementById('latest-booking');
  if (!wrap) return;
  if (!latest) { wrap.innerHTML = '<div style="color:var(--text-muted);font-size:0.9rem">No previous bookings found.</div>'; return; }
  const slot = APP.SLOTS.find(s => s.id === latest.slot);
  const trainer = APP.TRAINERS.find(t => t.id === latest.trainer);
  wrap.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
      <div class="card" style="padding:16px">
        <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:4px">Slot</div>
        <div style="font-weight:600">${slot?.label || latest.slot}</div>
        <div style="font-size:0.8rem;color:var(--text-muted)">${slot?.period || ''}</div>
      </div>
      <div class="card" style="padding:16px">
        <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:4px">Trainer</div>
        <div style="font-weight:600">${trainer?.name || latest.trainer}</div>
        <div style="font-size:0.8rem;color:var(--text-muted)">${trainer?.specialty || ''}</div>
      </div>
    </div>
    <div style="font-size:0.8rem;color:var(--text-muted);margin-top:10px">Booked on ${UI.formatDate(latest.date)}</div>`;
}

function renderSlots() {
  const wrap = document.getElementById('slots-wrap');
  if (!wrap) return;
  wrap.innerHTML = APP.SLOTS.map(s => {
    const taken = Bookings.isSlotTaken(s.id);
    return `
    <button class="slot-btn ${taken ? 'booked' : ''}" data-slot="${s.id}" ${taken ? 'disabled' : ''} onclick="selectSlot('${s.id}', this)">
      <div style="font-weight:600;font-size:0.9rem">${s.period}</div>
      <div style="font-size:0.82rem;margin-top:4px">${s.label}</div>
      ${taken ? '<div style="font-size:0.75rem;color:var(--text-dim);margin-top:4px">BOOKED</div>' : ''}
    </button>`;
  }).join('');
}

function renderTrainers() {
  const wrap = document.getElementById('trainers-wrap');
  if (!wrap) return;
  wrap.innerHTML = APP.TRAINERS.map(t => `
    <div class="trainer-card" data-trainer="${t.id}" onclick="selectTrainer('${t.id}', this)">
      <div class="trainer-name">${t.name}</div>
      <div class="trainer-spec">${t.specialty}</div>
    </div>`).join('');
}

function renderPlanOptions(currentPlan) {
  const wrap = document.getElementById('plans-wrap');
  if (!wrap) return;
  wrap.innerHTML = Object.entries(APP.PLANS).map(([key, p]) => `
    <div class="slot-btn ${key === currentPlan ? 'selected' : ''}" data-plan="${key}" onclick="selectPlan('${key}', this)" style="text-align:left">
      <div style="font-weight:700;font-size:0.9rem">${p.name}</div>
      <div style="color:var(--gold);font-family:var(--font-display);font-size:1.1rem;margin:4px 0">${UI.formatCurrency(p.price)}</div>
      <div style="font-size:0.78rem;color:var(--text-muted)">${p.duration} days</div>
    </div>`).join('');
}

let bookingState = { slot: null, trainer: null, plan: null };

window.selectSlot = function(id, el) {
  document.querySelectorAll('.slot-btn[data-slot]').forEach(b => b.classList.remove('selected'));
  el.classList.add('selected');
  bookingState.slot = id;
  updateSummary();
};
window.selectTrainer = function(id, el) {
  document.querySelectorAll('.trainer-card').forEach(b => b.classList.remove('selected'));
  el.classList.add('selected');
  bookingState.trainer = id;
  updateSummary();
};
window.selectPlan = function(id, el) {
  document.querySelectorAll('[data-plan]').forEach(b => b.classList.remove('selected'));
  el.classList.add('selected');
  bookingState.plan = id;
  updateSummary();
};

function updateSummary() {
  const slot    = APP.SLOTS.find(s => s.id === bookingState.slot);
  const trainer = APP.TRAINERS.find(t => t.id === bookingState.trainer);
  const plan    = APP.PLANS[bookingState.plan];

  document.getElementById('sum-slot')?.setText
    ? null
    : (document.getElementById('sum-slot') && (document.getElementById('sum-slot').textContent = slot ? slot.label : '—'));
  document.getElementById('sum-trainer') && (document.getElementById('sum-trainer').textContent = trainer ? trainer.name : '—');
  document.getElementById('sum-plan')    && (document.getElementById('sum-plan').textContent    = plan    ? plan.name    : '—');
  document.getElementById('sum-price')   && (document.getElementById('sum-price').textContent   = plan    ? UI.formatCurrency(plan.price) : '—');
}

function submitBooking() {
  const session = Auth.getSession();
  if (!bookingState.slot)    { UI.toast('Please select a time slot.',  'error'); return; }
  if (!bookingState.trainer) { UI.toast('Please select a trainer.',    'error'); return; }
  if (!bookingState.plan)    { UI.toast('Please select a plan.',       'error'); return; }

  Bookings.add({ memberId: session.memberId, ...bookingState });

  // Show confirmation
  const confirm = document.getElementById('booking-confirm');
  if (confirm) {
    confirm.classList.remove('hidden');
    const slot    = APP.SLOTS.find(s => s.id === bookingState.slot);
    const trainer = APP.TRAINERS.find(t => t.id === bookingState.trainer);
    document.getElementById('confirm-detail').textContent =
      `${slot?.label} with ${trainer?.name}`;
    confirm.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  UI.toast('Booking confirmed! 🎉', 'success');
  renderLatestBooking(session.memberId);
  renderSlots(); // refresh to mark slot as booked
}

/* ============================================================
   SECTION 11: CONTACT FORM
   ============================================================ */

function initContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = UI.validateForm([
      { id: 'c-name',    rules: { required: true },         msgId: 'c-name-err'  },
      { id: 'c-email',   rules: { required: true, email: true }, msgId: 'c-email-err' },
      { id: 'c-message', rules: { required: true, min: 10 }, msgId: 'c-msg-err'  }
    ]);
    if (!ok) return;
    UI.toast('Message sent! We\'ll get back to you soon.', 'success');
    form.reset();
  });
}

/* ============================================================
   SECTION 12: BOOTSTRAP — Run on DOMContentLoaded
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  // Always seed demo data
  seedDemoData();

  // Remove page loader
  setTimeout(() => {
    const loader = document.getElementById('page-loader');
    if (loader) {
      loader.style.opacity = '0';
      loader.style.transition = 'opacity 0.4s';
      setTimeout(() => loader.remove(), 400);
    }
  }, 600);

  // Init modules based on page
  initNavbar();
  initLoginPage();
  initDashboard();
  initPlanAutofill();
  initBookingPage();
  initContactForm();
  UI.initReveal();
});
