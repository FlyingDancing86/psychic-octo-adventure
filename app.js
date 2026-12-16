/* ============================================================
   拾光备忘 TimeNote — 首版 MVP（本地存储 · 零依赖）
   安排今天，也留住今天
   ============================================================ */

/* ---------- 常量与状态 ---------- */
const STORE_KEY = 'timenote.v1';

const MOODS = {
  happy:    { label: '开心', e: '😄', color: '#E8B45A' },
  fulfilled:{ label: '充实', e: '😊', color: '#9CAF88' },
  calm:     { label: '平淡', e: '😐', color: '#B0A99B' },
  tired:    { label: '疲惫', e: '😪', color: '#C98B7A' },
  anxious:  { label: '焦虑', e: '😣', color: '#8FA8B5' },
};

const NOTE_TYPES = {
  class:    { label: '课堂', e: '📚', cls: 'class' },
  creative: { label: '创作', e: '✨', cls: 'creative' },
  life:     { label: '生活', e: '🌿', cls: 'life' },
};

const TASK_TYPES = {
  course:   { label: '课程', e: '📖' },
  homework: { label: '作业', e: '📝' },
  activity: { label: '活动', e: '🎪' },
};

let state = load();
let currentView = 'today';
let planDate = todayStr();
let calCursor = startOfMonth(new Date());
let noteFilter = 'all';
let noteQuery = '';

// 首次打开（无历史数据）时，把示例数据写入 localStorage
try{ if(!localStorage.getItem(STORE_KEY)) save(); }catch(e){}

/* ---------- 工具函数 ---------- */
function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,7); }
function pad(n){ return n < 10 ? '0'+n : ''+n; }
function dstr(d){ return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
function todayStr(){ return dstr(new Date()); }
function parse(ds){ const [y,m,d] = ds.split('-').map(Number); return new Date(y, m-1, d); }
function startOfWeek(d){ const x = new Date(d); const day = (x.getDay()+6)%7; x.setDate(x.getDate()-day); x.setHours(0,0,0,0); return x; }
function startOfMonth(d){ return new Date(d.getFullYear(), d.getMonth(), 1); }
function addDays(d, n){ const x = new Date(d); x.setDate(x.getDate()+n); return x; }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function fmtCN(d){ const wd=['日','一','二','三','四','五','六'][d.getDay()]; return `${d.getMonth()+1}月${d.getDate()}日 星期${wd}`; }

/* ---------- 存储 ---------- */
function load(){
  try{
    const raw = localStorage.getItem(STORE_KEY);
    if(raw) return JSON.parse(raw);
  }catch(e){}
  return seed(); // 不在此处 save()：load 由 let state = load() 调用，此刻 state 尚在 TDZ
}
function save(s){
  state = s || state;
  try{ localStorage.setItem(STORE_KEY, JSON.stringify(state)); }catch(e){}
}

/* ---------- 示例数据（相对今天生成，还原 PPT 参考图场景） ---------- */
function seed(){
  const t = new Date();
  const w = startOfWeek(t);
  const d = n => dstr(addDays(t, n));
  return {
    tasks: [
      { id: uid(), title: '产品设计课', course: '产品设计', type: 'course', date: d(0), time: '09:30', done: false, reminder: true, createdAt: Date.now() },
      { id: uid(), title: '高等数学·习题课', course: '高等数学', type: 'course', date: d(0), time: '13:30', done: false, reminder: false, createdAt: Date.now() },
      { id: uid(), title: '交小组作业·竞品分析', course: '产品设计', type: 'homework', date: d(0), time: '18:00', done: false, reminder: true, createdAt: Date.now() },
      { id: uid(), title: '英语课 · 小组展示', course: '大学英语', type: 'course', date: d(1), time: '10:10', done: false, reminder: false, createdAt: Date.now() },
      { id: uid(), title: '高数作业 · 第5章', course: '高等数学', type: 'homework', date: d(1), time: '20:00', done: false, reminder: false, createdAt: Date.now() },
      { id: uid(), title: '社团例会', course: '摄影社', type: 'activity', date: d(2), time: '19:00', done: false, reminder: false, createdAt: Date.now() },
      { id: uid(), title: '阅读《设计中的设计》', course: '自我提升', type: 'activity', date: d(-1), time: '21:00', done: true, reminder: false, createdAt: Date.now() },
    ],
    moods: [
      { id: uid(), date: d(-1), mood: 'tired', note: '赶完两门作业，想早点睡', createdAt: Date.now() },
      { id: uid(), date: d(-2), mood: 'happy', note: '和朋友去逛了校园市集', createdAt: Date.now() },
      { id: uid(), date: d(-3), mood: 'fulfilled', note: '把灵感整理成了选题', createdAt: Date.now() },
      { id: uid(), date: d(-5), mood: 'calm', note: '午后在图书馆发呆，很安静', createdAt: Date.now() },
    ],
    notes: [
      { id: uid(), type: 'class', title: '校园旧物交换方案', content: '毕业季在宿舍楼下办一次旧物交换，先做小程序收集闲置。', tags: ['课程', '方案'], createdAt: Date.now()-86400000*2, updatedAt: Date.now()-86400000*2 },
      { id: uid(), type: 'creative', title: '短视频脚本：一天的大学生', content: '跟拍从早八到晚九，剪出真实的节奏感。', tags: ['创作', '短视频'], createdAt: Date.now()-86400000*3, updatedAt: Date.now()-86400000*3 },
      { id: uid(), type: 'life', title: '周末骑行路线', content: '沿江绿道，往返约20公里，傍晚出发不晒。', tags: ['生活', '运动'], createdAt: Date.now()-86400000*4, updatedAt: Date.now()-86400000*4 },
      { id: uid(), type: 'class', title: '面试准备清单', content: '整理作品集 + 准备自我介绍，投递前再过一遍。', tags: ['准备'], createdAt: Date.now()-86400000*5, updatedAt: Date.now()-86400000*5 },
    ],
    dailyPickup: [
      { id: uid(), date: d(-1), doneItems: ['阅读《设计中的设计》'], mood: '疲惫', notes: [], text: '今天把欠的阅读补上了，虽然累但心里踏实。', createdAt: Date.now()-86400000, updatedAt: Date.now()-86400000 },
      { id: uid(), date: d(-2), doneItems: [], mood: '开心', notes: ['校园市集'], text: '和朋友逛了市集，拍了好多照片。', createdAt: Date.now()-86400000*2, updatedAt: Date.now()-86400000*2 },
    ],
    settings: { remindersEnabled: false },
  };
}

/* ---------- 数据操作 ---------- */
function addTask(t){ state.tasks.push(t); save(); }
function updateTask(id, patch){ const t = state.tasks.find(x => x.id === id); if(t) Object.assign(t, patch); save(); }
function toggleTask(id){
  const t = state.tasks.find(x => x.id === id);
  if(t){ t.done = true; syncPickup(t.date); renderAll(); toast('已完成，已从列表移除 ✓'); }
}
function deleteTask(id){ state.tasks = state.tasks.filter(x => x.id !== id); save(); }

function addMood(m){ state.moods.unshift(m); syncPickup(m.date); }
function addNote(n){ state.notes.unshift(n); syncPickup(dstr(new Date(n.updatedAt))); }
function updateNote(id, patch){ const n = state.notes.find(x => x.id === id); if(n){ Object.assign(n, patch); n.updatedAt = Date.now(); syncPickup(dstr(new Date(n.updatedAt))); } else save(); }
function deleteNote(id){ state.notes = state.notes.filter(x => x.id !== id); save(); }
function removeTask(id){
  const t = state.tasks.find(x => x.id === id);
  const d = t ? t.date : todayStr();
  deleteTask(id); closeModal(); renderAll();
  syncPickup(d);
  toast('已删除任务');
}
function removeNote(id){
  const n = state.notes.find(x => x.id === id);
  const d = n ? dstr(new Date(n.updatedAt)) : todayStr();
  deleteNote(id); closeModal(); renderAll();
  syncPickup(d);
  toast('已删除灵感');
}

function aggregatePickup(date){
  const doneItems = state.tasks.filter(t => t.date === date && t.done).map(t => t.title);
  const moodObj = [...state.moods].filter(m => m.date === date).pop();
  const notes = state.notes
    .filter(n => dstr(new Date(n.updatedAt)) === date)
    .sort((a,b) => a.updatedAt - b.updatedAt)
    .map(n => n.title);
  return { doneItems, mood: moodObj ? MOODS[moodObj.mood].label : '', notes };
}
function syncPickup(date){
  const p = state.dailyPickup.find(x => x.date === date);
  if(p) Object.assign(p, aggregatePickup(date), { updatedAt: Date.now() });
  save();
}
function upsertPickup(date){
  let p = state.dailyPickup.find(x => x.date === date);
  if(!p){ p = { id: uid(), date, text: '', createdAt: Date.now() }; state.dailyPickup.unshift(p); }
  Object.assign(p, aggregatePickup(date), { updatedAt: Date.now() });
  save();
  return p;
}
function savePickupText(id){
  const p = state.dailyPickup.find(x => x.id === id);
  const el = document.getElementById('pkText');
  if(p){ p.text = el ? el.value.trim() : p.text; p.updatedAt = Date.now(); }
  save();
  closeModal(); renderAll(); toast('回顾已保存 ✨');
}
function getPickupNotes(p){
  if(p.notes && p.notes.length) return p.notes;
  if(p.note) return [p.note];
  return [];
}

/* ---------- 渲染入口 ---------- */
function renderAll(){
  renderTopbar();
  renderToday();
  renderPlan();
  renderNotes();
  renderReview();
}
function renderTopbar(){
  const t = new Date();
  document.getElementById('topbarDate').textContent = fmtCN(t);
}

/* ============ 今天 ============ */
function renderToday(){
  const el = document.getElementById('view-today');
  const today = todayStr();
  const pickup = state.dailyPickup.find(p => p.date === today);
  const phNotes = pickup ? getPickupNotes(pickup) : [];
  const todayTasks = state.tasks.filter(t => t.date === today && !t.done).sort((a,b) => (a.time||'').localeCompare(b.time||''));

  const hero = pickup
    ? `<div class="pickup-hero">
        <div class="ph-label">✦ 每日拾光</div>
        <div class="ph-title">${esc(pickup.text || '今日回顾')}</div>
        <div class="ph-sub">${pickup.doneItems.length ? '✔ 完成 ' + pickup.doneItems.length + ' 件事' : '今天还没有完成事项'}${pickup.mood ? ' · ' + pickup.mood : ''}${phNotes.length ? ' · ' + phNotes.length + ' 条灵感' : ''}</div>
        <div class="ph-actions"><button class="btn ghost" onclick="openPickup()">编辑回顾卡</button></div>
      </div>`
    : `<div class="pickup-hero">
        <div class="ph-label">✦ 每日拾光</div>
        <div class="ph-title">留住今天</div>
        <div class="ph-sub">把「完成的事 + 一次心情 + 一条灵感」串成一张回顾卡，随时可改、可跳过。</div>
        <div class="ph-actions"><button class="btn primary" onclick="openPickup()">生成今日回顾</button></div>
      </div>`;

  const moods = Object.entries(MOODS).map(([k,m]) =>
    `<button class="mood-chip" onclick="openMood('${k}')"><div class="e">${m.e}</div><div class="l">${m.label}</div></button>`
  ).join('');

  const tl = todayTasks.length ? todayTasks.map(t => {
    const typeCls = t.type === 'homework' ? 'home' : (t.type === 'activity' ? 'act' : '');
    return `<div class="tl-item">
      <div class="tl-time">${esc(t.time || '')}</div>
      <div class="tl-dot ${typeCls}"></div>
      <div class="tl-card">
        <div class="check ${t.done ? 'done' : ''}" onclick="toggleTask('${t.id}')">${t.done ? '✓' : ''}</div>
        <div class="tl-info">
          <div class="tl-title ${t.done ? 'tl-done' : ''}">${esc(t.title)}</div>
          <div class="tl-course">${TASK_TYPES[t.type] ? TASK_TYPES[t.type].e + ' ' : ''}${esc(t.course || '')}${t.reminder ? ' · 🔔' : ''}</div>
        </div>
      </div>
    </div>`;
  }).join('') : `<div class="empty"><span class="e">🍃</span>今天还没有安排，轻松一点</div>`;

  el.innerHTML = `
    ${hero}
    <div class="sec-title">记下此刻的心情 <span class="more">自愿记录 · 不做评分</span></div>
    <div class="mood-bar">${moods}</div>
    <div class="sec-title">今日日程</div>
    <div class="timeline">${tl}</div>
  `;
}

/* ============ 计划 ============ */
function renderPlan(){
  const el = document.getElementById('view-plan');
  const w = startOfWeek(new Date());
  const weekDays = Array.from({length:7}, (_,i) => addDays(w, i));
  const inWeek = t => { const d = parse(t.date); return d >= w && d <= addDays(w,6); };
  const weekTasks = state.tasks.filter(inWeek);
  const doneCount = weekTasks.filter(t => t.done).length;
  const todoCount = weekTasks.length - doneCount;

  const strip = weekDays.map(d => {
    const ds = dstr(d);
    const isToday = ds === todayStr();
    const active = ds === planDate ? 'active' : '';
    const has = state.tasks.filter(t => t.date === ds).length;
    return `<button class="date-pill ${isToday ? 'today' : ''} ${active}" onclick="setPlanDate('${ds}')">
      <div class="w">${['一','二','三','四','五','六','日'][(d.getDay()+6)%7]}</div>
      <div class="d">${d.getDate()}</div>
      <div class="n">${has ? has+' 项' : ''}</div>
    </button>`;
  }).join('');

  const dayTasks = state.tasks.filter(t => t.date === planDate && !t.done).sort((a,b) => (a.time||'').localeCompare(b.time||''));
  const groups = {};
  dayTasks.forEach(t => { const k = t.course || '其他'; (groups[k] = groups[k] || []).push(t); });

  const body = dayTasks.length ? Object.entries(groups).map(([course, list]) => `
    <div class="task-group">
      <div class="g-head"><span class="g-dot" style="background:var(--sage)"></span>${esc(course)}</div>
      ${list.map(t => `
        <div class="tl-item">
          <div class="tl-time">${esc(t.time || '')}</div>
          <div class="tl-dot ${t.type==='homework'?'home':t.type==='activity'?'act':''}"></div>
          <div class="tl-card">
            <div class="check ${t.done?'done':''}" onclick="toggleTask('${t.id}')">${t.done?'✓':''}</div>
            <div class="tl-info">
              <div class="tl-title ${t.done?'tl-done':''}">${esc(t.title)}</div>
              <div class="tl-course">${TASK_TYPES[t.type].e} ${TASK_TYPES[t.type].label}${t.reminder?' · 🔔 提醒':''}</div>
            </div>
            <button class="btn" style="padding:4px 8px;font-size:12px;color:var(--ink-3);background:none" onclick="openTask('${t.id}')">⋯</button>
          </div>
        </div>`).join('')}
    </div>`).join('')
    : `<div class="empty"><span class="e">📅</span>这一天暂无安排<br>点右下角 + 添加任务</div>`;

  el.innerHTML = `
    <div class="sec-title">本周概览</div>
    <div class="week-sum">
      <div class="week-stat"><div class="n">${todoCount}</div><div class="t">待完成</div></div>
      <div class="week-stat"><div class="n">${doneCount}</div><div class="t">已完成</div></div>
      <div class="week-stat"><div class="n">${weekTasks.length}</div><div class="t">本周总计</div></div>
    </div>
    <div class="sec-title">按天安排</div>
    <div class="date-strip">${strip}</div>
    <div class="sec-title">${planDate === todayStr() ? '今天' : planDate.slice(5).replace('-','月')+'日'} 的任务</div>
    ${body}
  `;
}

/* ============ 灵感 ============ */
function noteCardsHtml(){
  let list = state.notes.slice();
  if(noteFilter !== 'all') list = list.filter(n => n.type === noteFilter);
  if(noteQuery) {
    const q = noteQuery.toLowerCase();
    list = list.filter(n => (n.title + n.content + (n.tags||[]).join(' ')).toLowerCase().includes(q));
  }
  list.sort((a,b) => b.updatedAt - a.updatedAt);

  if(!list.length){
    return (noteFilter !== 'all' || noteQuery)
      ? `<div class="empty" style="grid-column:1/-1"><span class="e">🔍</span>没有匹配的灵感<br>换个关键词或分类试试</div>`
      : `<div class="empty" style="grid-column:1/-1"><span class="e">💡</span>还没有灵感的影子<br>先记下一句话，稍后再整理</div>`;
  }

  return list.map(n => {
    const t = NOTE_TYPES[n.type];
    const date = new Date(n.updatedAt);
    return `<div class="note-card ${t.cls}" onclick="openNote('${n.id}')">
      <div class="n-tag">${t.e} ${t.label}</div>
      <div class="n-title">${esc(n.title)}</div>
      <div class="n-body">${esc(n.content)}</div>
      <div class="n-foot"><span>${date.getMonth()+1}月${date.getDate()}日</span><span>${(n.tags||[]).map(x=>'#'+esc(x)).join(' ')}</span></div>
    </div>`;
  }).join('');
}

function renderNotes(){
  const el = document.getElementById('view-notes');
  const chips = [['all','全部'],['class','课堂'],['creative','创作'],['life','生活']].map(([k,l]) =>
    `<button class="chip ${noteFilter===k?'active':''}" onclick="setNoteFilter('${k}')">${l}</button>`
  ).join('');

  el.innerHTML = `
    <div class="notes-tool">
      <div class="search">🔍<input id="noteSearch" placeholder="搜索标题、内容、标签…" value="${esc(noteQuery)}" oninput="onNoteSearch(this.value)"></div>
    </div>
    <div class="chips">${chips}</div>
    <div class="note-grid" id="noteGrid">${noteCardsHtml()}</div>
  `;
}

/* ============ 回顾 ============ */
function renderReview(){
  const el = document.getElementById('view-review');
  const y = calCursor.getFullYear(), m = calCursor.getMonth();
  const first = new Date(y, m, 1);
  const startOffset = (first.getDay()+6)%7;
  const daysInMonth = new Date(y, m+1, 0).getDate();
  const today = todayStr();

  let cells = '';
  const wd = ['一','二','三','四','五','六','日'];
  cells += wd.map(w => `<div class="wd">${w}</div>`).join('');
  for(let i=0;i<startOffset;i++) cells += `<div class="cal-day"></div>`;
  for(let d=1; d<=daysInMonth; d++){
    const ds = `${y}-${pad(m+1)}-${pad(d)}`;
    const moods = state.moods.filter(x => x.date === ds);
    const mood = moods[0];
    const isToday = ds === today;
    cells += `<div class="cal-day ${mood?'has':''} ${isToday?'dim':''}" style="${mood?'background:'+MOODS[mood.mood].color+'22':''}" onclick="openDay('${ds}')">
      <span>${d}</span>${mood ? `<span class="dot" style="background:${MOODS[mood.mood].color}"></span>` : ''}
    </div>`;
  }

  // 最近心情
  const recent = state.moods.slice(0, 5).map(m => `
    <div class="mood-item">
      <div class="e">${MOODS[m.mood].e}</div>
      <div class="t"><div class="n">${esc(m.note) || MOODS[m.mood].label}</div><div class="d">${MOODS[m.mood].label} · ${esc(m.date)}</div></div>
    </div>`).join('');

  // 拾光历史
  const history = state.dailyPickup.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(p => `
    <div class="mood-item" onclick="openPickup('${p.id}')">
      <div class="e">✨</div>
      <div class="t"><div class="n">${esc(p.text) || '（未填写）'}</div><div class="d">${esc(p.date)}${p.mood?' · '+p.mood:''}</div></div>
    </div>`).join('');

  el.innerHTML = `
    <div class="sec-title">心情日历 <span class="more">按日期回看</span></div>
    <div class="cal">
      <div class="cal-head">
        <button class="cal-nav" onclick="calNav(-1)">‹</button>
        <div class="m">${y} 年 ${m+1} 月</div>
        <button class="cal-nav" onclick="calNav(1)">›</button>
      </div>
      <div class="cal-grid">${cells}</div>
    </div>

    <div class="sec-title">最近心情</div>
    <div class="mood-list">${recent || '<div class="empty">还没有记录</div>'}</div>

    <div class="sec-title">每日拾光 · 回顾卡</div>
    <div class="mood-list">${history || '<div class="empty">还没有回顾卡</div>'}</div>

    <div class="sec-title">设置</div>
    <div class="card">
      <div class="setting-row">
        <div><div class="s-l">截止前提醒</div><div class="s-d">需浏览器通知权限，演示环境可能不可用</div></div>
        <button class="switch ${state.settings.remindersEnabled?'on':''}" onclick="toggleReminder()"></button>
      </div>
      <div class="setting-row">
        <div><div class="s-l">恢复示例数据</div><div class="s-d">清空当前数据，重置为演示数据</div></div>
        <button class="btn" style="padding:7px 13px;font-size:12.5px;color:#C05B4D" onclick="resetData()">重置</button>
      </div>
    </div>
  `;
}

/* ============ 导航 / 切换 ============ */
function switchView(v){
  currentView = v;
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === v));
  document.querySelectorAll('.view').forEach(s => s.classList.toggle('active', s.id === 'view-' + v));
  document.querySelector('.views').scrollTop = 0;
  const fab = document.getElementById('fabAdd');
  if(fab) fab.style.display = (v === 'plan' || v === 'notes') ? 'flex' : 'none';
}
function onFabAdd(){
  if(currentView === 'notes') openNote();
  else openTask();
}
function setPlanDate(ds){ planDate = ds; renderPlan(); }
function setNoteFilter(f){ noteFilter = f; renderNotes(); }
function onNoteSearch(v){
  noteQuery = v;
  const g = document.getElementById('noteGrid');
  if(g) g.innerHTML = noteCardsHtml();
}
function calNav(dir){ calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth()+dir, 1); renderReview(); }

/* ============ 模态框 ============ */
function openModal(html){
  document.getElementById('modal').innerHTML = `<div class="m-handle"></div>` + html;
  document.getElementById('modal').classList.add('show');
  document.getElementById('modalBackdrop').classList.add('show');
}
function closeModal(){
  document.getElementById('modal').classList.remove('show');
  document.getElementById('modalBackdrop').classList.remove('show');
}
document.getElementById('modalBackdrop').addEventListener('click', closeModal);

function toast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), 1800);
}

/* --- 心情 --- */
function openMood(preset){
  const opts = Object.entries(MOODS).map(([k,m]) =>
    `<div class="opt ${k===preset?'active':''}" data-k="${k}" onclick="pickMoodOpt(this)">${m.e}<br>${m.label}</div>`).join('');
  openModal(`
    <div class="m-title">记下此刻的心情</div>
    <div class="field"><div class="seg" id="moodSeg">${opts}</div></div>
    <div class="field"><textarea id="moodNote" placeholder="补一句话，记录当时发生的事…"></textarea></div>
    <div class="field"><div class="hint">自愿记录，可跳过 · 系统不做情绪评分，也不替你判断好坏</div></div>
    <div class="m-actions"><button class="btn" onclick="closeModal()">取消</button><button class="btn sage" onclick="saveMood()">保存心情</button></div>
  `);
  window._mood = preset;
}
function pickMoodOpt(el){
  document.querySelectorAll('#moodSeg .opt').forEach(o => o.classList.remove('active'));
  el.classList.add('active');
  window._mood = el.dataset.k;
}
function saveMood(){
  const note = document.getElementById('moodNote').value.trim();
  addMood({ id: uid(), date: todayStr(), mood: window._mood, note, createdAt: Date.now() });
  closeModal(); renderAll();
  toast('已记下此刻的心情 💛');
}

/* --- 任务 --- */
function openTask(id){
  const t = id ? state.tasks.find(x => x.id === id) : null;
  const typeOpts = Object.entries(TASK_TYPES).map(([k,v]) =>
    `<option value="${k}" ${t&&t.type===k?'selected':''}>${v.e} ${v.label}</option>`).join('');
  openModal(`
    <div class="m-title">${t ? '编辑任务' : '新建任务'}</div>
    <div class="field"><label>任务名称</label><input id="tTitle" value="${t?esc(t.title):''}" placeholder="例如：交小组作业"></div>
    <div class="field"><label>所属（课程 / 分组）</label><input id="tCourse" value="${t?esc(t.course):''}" placeholder="例如：产品设计"></div>
    <div class="field"><label>类型</label><select id="tType">${typeOpts}</select></div>
    <div class="field" style="display:flex;gap:10px">
      <div style="flex:1"><label>日期</label><input id="tDate" type="date" value="${t?t.date:planDate}"></div>
      <div style="flex:1"><label>时间</label><input id="tTime" type="time" value="${t?t.time:'09:00'}"></div>
    </div>
    <div class="field"><label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" id="tReminder" ${t&&t.reminder?'checked':''} style="width:auto"> 截止前提醒</label></div>
    <div class="m-actions">
      ${t ? `<button class="btn" style="color:#C05B4D" onclick="removeTask('${t.id}')">删除</button>` : ''}
      <button class="btn" onclick="closeModal()">取消</button>
      <button class="btn sage" onclick="saveTask('${t?t.id:''}')">保存</button>
    </div>
  `);
}
function saveTask(id){
  const title = document.getElementById('tTitle').value.trim();
  if(!title){ toast('请填写任务名称'); return; }
  const data = {
    title,
    course: document.getElementById('tCourse').value.trim(),
    type: document.getElementById('tType').value,
    date: document.getElementById('tDate').value,
    time: document.getElementById('tTime').value,
    reminder: document.getElementById('tReminder').checked,
  };
  if(id) updateTask(id, data); else addTask({ id: uid(), done: false, createdAt: Date.now(), ...data });
  planDate = data.date;
  closeModal(); renderAll();
  toast(id ? '已更新任务' : '已添加任务 ✅');
}

/* --- 灵感 --- */
function openNote(id){
  const n = id ? state.notes.find(x => x.id === id) : null;
  const typeOpts = Object.entries(NOTE_TYPES).map(([k,v]) =>
    `<div class="opt ${n&&n.type===k?'active':''}" data-k="${k}" onclick="pickNoteType(this)">${v.e}<br>${v.label}</div>`).join('');
  openModal(`
    <div class="m-title">${n ? '编辑灵感' : '记下一个灵感'}</div>
    <div class="field"><label>类型</label><div class="seg" id="noteSeg">${typeOpts}</div></div>
    <div class="field"><label>标题</label><input id="nTitle" value="${n?esc(n.title):''}" placeholder="一句话说清这个想法"></div>
    <div class="field"><label>内容</label><textarea id="nContent" placeholder="先保存，再整理…">${n?esc(n.content):''}</textarea></div>
    <div class="field"><label>标签（用空格分隔）</label><input id="nTags" value="${n?esc((n.tags||[]).join(' ')):''}" placeholder="课堂 方案"></div>
    <div class="m-actions">
      ${n ? `<button class="btn" style="color:#C05B4D" onclick="removeNote('${n.id}')">删除</button>` : ''}
      <button class="btn" onclick="closeModal()">取消</button>
      <button class="btn sage" onclick="saveNote('${n?n.id:''}')">保存</button>
    </div>
  `);
  window._noteType = n ? n.type : 'creative';
}
function pickNoteType(el){
  document.querySelectorAll('#noteSeg .opt').forEach(o => o.classList.remove('active'));
  el.classList.add('active');
  window._noteType = el.dataset.k;
}
function saveNote(id){
  const title = document.getElementById('nTitle').value.trim();
  if(!title){ toast('请填一个标题'); return; }
  const data = {
    type: window._noteType,
    title,
    content: document.getElementById('nContent').value.trim(),
    tags: document.getElementById('nTags').value.trim().split(/\s+/).filter(Boolean),
  };
  if(id) updateNote(id, data); else addNote({ id: uid(), createdAt: Date.now(), updatedAt: Date.now(), ...data });
  closeModal(); renderAll();
  toast(id ? '已更新灵感' : '灵感已收好 💡');
}
/* --- 每日拾光 --- */
function openPickup(id){
  let p;
  if(id){ p = state.dailyPickup.find(x => x.id === id); }
  else { p = upsertPickup(todayStr()); }
  if(!p) return;
  const notes = getPickupNotes(p);
  openModal(`
    <div class="m-title">✨ 每日拾光 · ${esc(p.date)}</div>
    <div class="field"><label>今日已完成</label>
      <div class="seg" style="cursor:default">${p.doneItems.length ? p.doneItems.map(x=>`<div class="opt" style="flex:auto;cursor:default">✔ ${esc(x)}</div>`).join('') : '<div class="opt" style="flex:1;cursor:default">暂无完成事项</div>'}</div>
    </div>
    <div class="field"><label>心情</label><input value="${p.mood || '（今天还没记心情）'}" disabled></div>
    <div class="field"><label>灵感</label>
      ${notes.length ? notes.map(t => `<div class="pk-line">💡 ${esc(t)}</div>`).join('') : '<div class="pk-line dim">（今天还没存灵感）</div>'}
    </div>
    <div class="field"><label>写下今天的回顾</label><textarea id="pkText" placeholder="用自己的话留住今天…">${esc(p.text)}</textarea></div>
    <div class="field"><div class="hint">没有内容的部分可跳过 · 不设置连续打卡惩罚</div></div>
    <div class="m-actions"><button class="btn" onclick="closeModal()">取消</button><button class="btn sage" onclick="savePickupText('${p.id}')">保存回顾</button></div>
  `);
}

/* --- 心情日历 · 某天 --- */
function openDay(ds){
  const moods = state.moods.filter(m => m.date === ds);
  const tasks = state.tasks.filter(t => t.date === ds);
  const done = tasks.filter(t=>t.done).length;
  const list = moods.map(m => `
    <div class="mood-item"><div class="e">${MOODS[m.mood].e}</div><div class="t"><div class="n">${esc(m.note)||MOODS[m.mood].label}</div><div class="d">${MOODS[m.mood].label}</div></div></div>`).join('');
  openModal(`
    <div class="m-title">${esc(ds)}</div>
    <div class="field"><div class="hint">${tasks.length ? `这一天有 ${tasks.length} 项任务（完成 ${done} 项）` : '这一天没有任务'}</div></div>
    ${moods.length ? `<div class="mood-list">${list}</div>` : '<div class="empty"><span class="e">🌤</span>这一天没有心情记录</div>'}
    <div class="m-actions"><button class="btn block" onclick="closeModal()">关闭</button></div>
  `);
}

/* --- 设置 --- */
function toggleReminder(){
  state.settings.remindersEnabled = !state.settings.remindersEnabled;
  save();
  if(state.settings.remindersEnabled){
    if('Notification' in window){
      Notification.requestPermission().then(p => toast(p === 'granted' ? '已开启提醒 🔔' : '通知权限未授予'));
    } else toast('此环境不支持通知');
  } else toast('已关闭提醒');
  renderReview();
}
function resetData(){
  if(!confirm('确定清空当前数据并恢复示例数据吗？')) return;
  save(seed());
  planDate = todayStr(); noteFilter = 'all'; noteQuery = '';
  renderAll();
  toast('已恢复示例数据');
}

/* ============ 启动 ============ */
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => switchView(t.dataset.view)));
window.addEventListener('DOMContentLoaded', () => {
  renderAll();
});
// 兜底：若脚本在 DOM 就绪后加载
if(document.readyState !== 'loading') renderAll();

/* PWA：注册 Service Worker（仅 http/https 下生效，file:// 会自动跳过） */
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

/* 简单提醒：每分钟检查一次今天的提醒任务 */
setInterval(() => {
  if(!state.settings.remindersEnabled) return;
  const now = new Date();
  const hm = pad(now.getHours()) + ':' + pad(now.getMinutes());
  state.tasks.forEach(t => {
    if(t.date === todayStr() && !t.done && t.reminder && t.time === hm){
      if('Notification' in window && Notification.permission === 'granted'){
        new Notification('拾光备忘 · 提醒', { body: t.title });
      } else {
        toast('🔔 ' + t.title);
      }
    }
  });
}, 60000);
