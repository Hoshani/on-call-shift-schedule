// ===== بيانات داخلية =====
let teams = [];         // [{ name: 'فريق 1', members: [] }, ...]
let scheduleData = [];  // [{ start: Date, end: Date, assignments: { [teamName]: member } }]

// نبدأ فقط بعد جاهزية الـ DOM
window.addEventListener('DOMContentLoaded', () => {
  // تهيئة عدد الفرق الافتراضي
  const teamCountEl = document.getElementById('teamCount');
  const n = parseInt(teamCountEl && teamCountEl.value, 10) || 2;
  initTeams(n);
  renderTeamsForm();

  // التاريخ الافتراضي = الأحد من نفس أسبوع اليوم
  const startDateEl = document.getElementById('startDate');
  if (startDateEl) {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 = الأحد
    const sunday = new Date(today);
    sunday.setHours(0, 0, 0, 0);
    sunday.setDate(today.getDate() - dayOfWeek);
    const yyyy = sunday.getFullYear();
    const mm = String(sunday.getMonth() + 1).padStart(2, '0');
    const dd = String(sunday.getDate()).padStart(2, '0');
    startDateEl.value = `${yyyy}-${mm}-${dd}`;
  }

  // أحداث رئيسية
  document.getElementById('applyTeamCount').addEventListener('click', () => {
    const n2 = parseInt(document.getElementById('teamCount').value, 10);
    if (!Number.isInteger(n2) || n2 < 1) return;
    resizeTeams(n2);
    renderTeamsForm();
  });

  document.getElementById('generateBtn').addEventListener('click', generateSchedule);
  document.getElementById('copyBtn').addEventListener('click', copyMarkdown);
});

// ===== Functions =====
function initTeams(n) {
  teams = [];
  for (let i = 0; i < n; i++) {
    teams.push({ name: 'فريق ' + (i + 1), members: [] });
  }
}

function resizeTeams(n) {
  if (n > teams.length) {
    for (let i = teams.length; i < n; i++) {
      teams.push({ name: 'فريق ' + (i + 1), members: [] });
    }
  } else if (n < teams.length) {
    teams.length = n;
  }
}

function renderTeamsForm() {
  const container = document.getElementById('teamsContainer');
  container.innerHTML = '';

  teams.forEach((team, tIndex) => {
    // قسم الفريق (بطاقة)
    const section = document.createElement('section');
    section.className = 'card';

    // عنوان
    const h3 = document.createElement('h3');
    h3.className = 'card-title';
    h3.textContent = team.name;
    section.appendChild(h3);

    // اسم الفريق
    const nameWrap = document.createElement('div');
    nameWrap.className = 'space-y-2';

    const nameLbl = document.createElement('label');
    nameLbl.setAttribute('for', 'teamName_' + tIndex);
    nameLbl.className = 'label';
    nameLbl.textContent = 'اسم الفريق:';

    const nameInp = document.createElement('input');
    nameInp.id = 'teamName_' + tIndex;
    nameInp.value = team.name;
    nameInp.className = 'input w-48';
    nameInp.addEventListener('input', (e) => {
      teams[tIndex].name = e.target.value || ('فريق ' + (tIndex + 1));
      renderTeamsForm();            // يحدّث العنوان والقائمة
      if (scheduleData.length) rebuildScheduleTable(); // مزامنة الجدول/Markdown
    });

    nameWrap.appendChild(nameLbl);
    nameWrap.appendChild(nameInp);
    section.appendChild(nameWrap);

    // إضافة عضو
    const addWrap = document.createElement('div');
    addWrap.className = 'flex items-center gap-2 mt-4';

    const addLbl = document.createElement('label');
    addLbl.setAttribute('for', 'memberInp_' + tIndex);
    addLbl.className = 'label';
    addLbl.textContent = 'عضو جديد:';

    const memberInp = document.createElement('input');
    memberInp.id = 'memberInp_' + tIndex;
    memberInp.placeholder = 'أدخل اسم العضو';
    memberInp.className = 'input w-48';

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.textContent = 'أضف';
    addBtn.className = 'btn';
    addBtn.addEventListener('click', () => {
      const name = (memberInp.value || '').trim();
      if (!name) return;
      teams[tIndex].members.push(name);
      memberInp.value = '';
      renderTeamsForm();
    });

    addWrap.appendChild(addLbl);
    addWrap.appendChild(memberInp);
    addWrap.appendChild(addBtn);
    section.appendChild(addWrap);

    // قائمة الأعضاء
    const listTitle = document.createElement('h4');
    listTitle.className = 'text-base font-semibold mt-6';
    listTitle.textContent = 'الأعضاء';

    const ul = document.createElement('ul');
    ul.className = 'space-y-2';

    team.members.forEach((m, mIndex) => {
      const li = document.createElement('li');
      li.className = 'flex items-center gap-2';

      const nameSpan = document.createElement('span');
      nameSpan.textContent = m;

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.textContent = 'حذف';
      delBtn.className = 'btn-red btn-red-outline btn-sm';
      delBtn.addEventListener('click', () => {
        teams[tIndex].members.splice(mIndex, 1);
        renderTeamsForm();
      });

      li.appendChild(nameSpan);
      li.appendChild(delBtn);
      ul.appendChild(li);
    });

    section.appendChild(listTitle);
    section.appendChild(ul);

    container.appendChild(section);
  });
}

function generateSchedule() {
  const periodCount = parseInt(document.getElementById('periodCount').value, 10);
  const shiftDays = parseInt(document.getElementById('shiftDays').value, 10);
  const startDateStr = document.getElementById('startDate').value;

  if (!Number.isInteger(periodCount) || periodCount < 1) {
    alert('عدد الفترات غير صالح'); return;
  }
  if (!Number.isInteger(shiftDays) || shiftDays < 1) {
    alert('مدة المناوبة غير صالحة'); return;
  }
  if (!startDateStr) { alert('اختر تاريخ البداية'); return; }

  // تحقق من توفر أعضاء
  if (teams.some(t => t.members.length === 0)) {
    alert('أضف أعضاء لكل فريق قبل التوليد'); return;
  }

  // بناء البيانات
  scheduleData = [];
  const start = new Date(startDateStr + 'T00:00:00');
  for (let i = 0; i < periodCount; i++) {
    const s = addDays(start, i * shiftDays);
    const e = addDays(s, shiftDays - 1);
    const assignments = {};
    teams.forEach((t) => {
      const member = t.members[i % t.members.length] || 'N/A';
      assignments[t.name] = member;
    });
    scheduleData.push({ start: s, end: e, assignments });
  }

  rebuildScheduleTable();
}

// function rebuildScheduleTable() {
//   const container = document.getElementById('scheduleContainer');
//   container.innerHTML = '';
//   if (!scheduleData.length) return;

//   // جدول منسّق
//   const table = document.createElement('table');
//   table.className = 'table';

//   const thead = document.createElement('thead');
//   const trHead = document.createElement('tr');

//   const thDate = document.createElement('th');
//   thDate.textContent = 'الفترة (من - إلى)';
//   trHead.appendChild(thDate);

//   teams.forEach(t => {
//     const th = document.createElement('th');
//     th.textContent = t.name;
//     trHead.appendChild(th);
//   });

//   thead.appendChild(trHead);
//   table.appendChild(thead);

//   const tbody = document.createElement('tbody');
//   scheduleData.forEach((row) => {
//     const tr = document.createElement('tr');

//     const tdDate = document.createElement('td');
//     tdDate.textContent = formatDate(row.start) + ' - ' + formatDate(row.end);
//     tr.appendChild(tdDate);

//     teams.forEach((t) => {
//       const td = document.createElement('td');
//       const inp = document.createElement('input');
//       inp.className = 'input w-full';
//       inp.value = row.assignments[t.name] || '';
//       inp.addEventListener('input', (e) => {
//         if (!(t.name in row.assignments)) {
//           const oldKeys = Object.keys(row.assignments);
//           const maybeOld = oldKeys.find(k => !teams.some(tt => tt.name === k));
//           if (maybeOld) {
//             row.assignments[t.name] = row.assignments[maybeOld];
//             delete row.assignments[maybeOld];
//           } else {
//             row.assignments[t.name] = '';
//           }
//         }
//         row.assignments[t.name] = e.target.value;
//         buildMarkdown();
//       });
//       td.appendChild(inp);
//       tr.appendChild(td);
//     });

//     tbody.appendChild(tr);
//   });

//   table.appendChild(tbody);
//   container.appendChild(table);

//   buildMarkdown();
// }

function rebuildScheduleTable() {
  const container = document.getElementById('scheduleContainer');
  container.innerHTML = '';
  if (!scheduleData.length) return;

  // جدول منسّق
  const table = document.createElement('table');
  table.className = 'table';

  const thead = document.createElement('thead');
  const trHead = document.createElement('tr');

  const thDate = document.createElement('th');
  thDate.textContent = 'الفترة (من - إلى)';
  trHead.appendChild(thDate);

  teams.forEach(t => {
    const th = document.createElement('th');
    th.textContent = t.name;
    trHead.appendChild(th);
  });

  thead.appendChild(trHead);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  scheduleData.forEach((row) => {
    const tr = document.createElement('tr');

    // العمود الأول: التاريخ
    const tdDate = document.createElement('td');
    tdDate.textContent = formatDate(row.start) + ' - ' + formatDate(row.end);
    tr.appendChild(tdDate);

    // أعمدة الفرق
    teams.forEach((t) => {
      const td = document.createElement('td');

      // قائمة منسدلة للأعضاء
      const sel = document.createElement('select');
      sel.className = 'input w-full';

      // خيارات الأعضاء الخاصة بالفريق
      t.members.forEach(m => {
        const opt = document.createElement('option');
        opt.value = m;
        opt.textContent = m;
        if (row.assignments[t.name] === m) {
          opt.selected = true;
        }
        sel.appendChild(opt);
      });

      sel.addEventListener('change', (e) => {
        row.assignments[t.name] = e.target.value;
        buildMarkdown();
      });

      td.appendChild(sel);
      tr.appendChild(td);
    });

    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  container.appendChild(table);

  buildMarkdown();
}


function buildMarkdown() {
  let md = 'تحديث جدول المناوبات للفترة التالية:\n\n';
  const includeTeams = document.getElementById('includeTeamNames').checked;

  scheduleData.forEach(row => {
    md += `*${formatDate(row.start)} - ${formatDate(row.end)}*\n`;
    teams.forEach(t => {
      const val = row.assignments[t.name] || '';
      md += includeTeams ? `- ${val} (${t.name})\n` : `- ${val}\n`;
    });
    md += '\n';
  });

  md += '\nفي حال تعارض إجازة أو ظرف طارئ يمكن التنسيق وتحديث الجدول.';
  document.getElementById('markdownOut').value = md.trim();
}

function copyMarkdown() {
  const txt = document.getElementById('markdownOut').value || '';
  if (!txt) { alert('لا يوجد نص لنسخه'); return; }
  navigator.clipboard.writeText(txt)
    .then(() => alert('تم النسخ'))
    .catch(() => alert('تعذر النسخ'));
}

// ===== Utils =====
function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}
function pad2(n) { return String(n).padStart(2, '0'); }
function formatDate(date) {
  return date.getFullYear() + '/' + pad2(date.getMonth() + 1) + '/' + pad2(date.getDate());
}
