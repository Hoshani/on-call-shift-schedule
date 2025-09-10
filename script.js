// ===== i18n =====
const i18n = {
    ar: {
        settings: "الإعدادات",
        teams: "الفرق والأعضاء",
        generate: "التوليد",
        periods: "عدد الفترات",
        shiftDays: "مدة المناوبة (أيام)",
        startDate: "تاريخ بداية الجدول",
        teamCount: "عدد الفرق",
        teamName: "اسم الفريق",
        newMember: "عضو جديد",
        members: "الأعضاء",
        add: "أضف",
        delete: "حذف",
        generateBtn: "توليد الجدول",
        copyBtn: "نسخ Markdown",
        selectMember: "— اختر عضو —",
        mdHeader: "تحديث جدول المناوبات للفترة التالية:",
        mdFooter: "في حال تعارض إجازة أو ظرف طارئ يمكن التنسيق مع الأعضاء وتحديث الجدول.",
        periodCol: "الفترة (من - إلى)",
        applyBtn: "تطبيق",
        mainTitle: "مولد جدول المناوبات",
        includeTeamNamesLabel: "إظهار اسم الفريق في Markdown",
            importTitle: "استيراد جدول سابق",
    importPasteLabel: "الصق Markdown هنا",
    importBtn: "استيراد Markdown",
    parseError: "تعذر قراءة Markdown المُلصق. تأكد من التنسيق.",
    teamCountMismatch: "عدد الفرق في Markdown مختلف. تم ضبط الفرق تلقائيًا.",


    },
    en: {
        settings: "Settings",
        teams: "Teams & Members",
        generate: "Generate",
        periods: "Number of Periods",
        shiftDays: "Shift Length (days)",
        startDate: "Schedule Start Date",
        teamCount: "Number of Teams",
        teamName: "Team Name",
        newMember: "New Member",
        members: "Members",
        add: "Add",
        delete: "Delete",
        generateBtn: "Generate Schedule",
        copyBtn: "Copy Markdown",
        selectMember: "— Select Member —",
        mdHeader: "Shift schedule update for the following period:",
        mdFooter: "In case of vacation conflicts or emergencies, please coordinate with teammates and update the schedule.",
        periodCol: "Period (From - To)",
        applyBtn: "Apply",
        mainTitle: "On-Call Shift Schedule Generator",
        includeTeamNamesLabel: "Include Team Names in Markdown",
            importTitle: "Import Previous Schedule",
    importPasteLabel: "Paste Markdown here",
    importBtn: "Import Markdown",
    parseError: "Couldn’t parse the pasted Markdown. Please check the format.",
    teamCountMismatch: "Team count differs in Markdown. Teams were adjusted automatically.",

    }
};

let currentLang = "ar";

// ===== بيانات داخلية =====
let teams = [];         // [{ name: 'فريق 1', members: [] }, ...]
let scheduleData = [];  // [{ start: Date, end: Date, assignments: { [teamName]: member } }]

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

// ===== Helper: منع التكرار =====

function memberExistsInTeam(teamIndex, name) {
    const n = (name || '').trim();
    if (!n) return false;
    return teams[teamIndex].members.some(m => m.trim() === n);
}

// ===== DOM Ready =====
window.addEventListener('DOMContentLoaded', () => {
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

    // تبديل اللغة
    const langSel = document.getElementById('langSelect');
    if (langSel) {
        langSel.addEventListener('change', (e) => {
            currentLang = e.target.value;
            renderTeamsForm();
            if (scheduleData.length) rebuildScheduleTable();
            buildMarkdown();
            translateStatic();
        });
    }

    // زر الاستيراد
  const importBtn = document.getElementById('importBtn');
  if (importBtn) {
    importBtn.addEventListener('click', importMarkdown);
  }

    translateStatic();
});

// ===== Teams =====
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

function renderTeamsForm(focusIndex) {
    const t = i18n[currentLang];
    const container = document.getElementById('teamsContainer');
    container.innerHTML = '';

    teams.forEach((team, tIndex) => {
        const section = document.createElement('section');
        section.className = 'card';

        const h3 = document.createElement('h3');
        h3.className = 'card-title';
        h3.textContent = team.name;
        section.appendChild(h3);

        // اسم الفريق
        const nameWrap = document.createElement('div');
        nameWrap.className = 'space-y-2';
        const nameLbl = document.createElement('label');
        nameLbl.className = 'label';
        nameLbl.textContent = t.teamName + ":";
        const nameInp = document.createElement('input');
        nameInp.id = 'teamName_' + tIndex;
        nameInp.value = team.name;
        nameInp.className = 'input w-48';
        nameInp.addEventListener('focusout', (e) => {
            const oldName = team.name;
            const newName = (e.target.value || (t.teamName + ' ' + (tIndex + 1))).trim();
            if (oldName !== newName) {
                teams[tIndex].name = newName;
                if (scheduleData.length) {
                    scheduleData.forEach(row => {
                        if (row.assignments[oldName] !== undefined) {
                            row.assignments[newName] = row.assignments[oldName];
                            delete row.assignments[oldName];
                        }
                    });
                    rebuildScheduleTable();
                }
            }
            renderTeamsForm();
        });
        nameWrap.appendChild(nameLbl);
        nameWrap.appendChild(nameInp);
        section.appendChild(nameWrap);

        // إضافة عضو
        const addWrap = document.createElement('div');
        addWrap.className = 'flex items-center gap-2 mt-4';
        const addLbl = document.createElement('label');
        addLbl.className = 'label';
        addLbl.textContent = t.newMember + ":";
        const memberInp = document.createElement('input');
        memberInp.id = 'memberInp_' + tIndex;
        memberInp.placeholder = t.newMember;
        memberInp.className = 'input w-48';
        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.textContent = t.add;
        addBtn.className = 'btn';
        addBtn.addEventListener('click', () => {
            const name = (memberInp.value || '').trim();
            if (!name) return;
            if (memberExistsInTeam(tIndex, name)) {
                alert(currentLang === "ar" ? "هذا العضو موجود بالفعل في نفس الفريق." : "Member already exists in this team.");
                return;
            }

            teams[tIndex].members.push(name);
            memberInp.value = '';
            renderTeamsForm(memberInp.id);
        });
        memberInp.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                addBtn.click();
            }
        });
        addWrap.appendChild(addLbl);
        addWrap.appendChild(memberInp);
        addWrap.appendChild(addBtn);
        section.appendChild(addWrap);

        // قائمة الأعضاء
        const listTitle = document.createElement('h4');
        listTitle.className = 'text-base font-semibold mt-6';
        listTitle.textContent = t.members;
        const ul = document.createElement('ul');
        ul.className = 'space-y-2';
        team.members.forEach((m, mIndex) => {
            const li = document.createElement('li');
            li.className = 'flex items-center gap-2';
            const nameSpan = document.createElement('span');
            nameSpan.textContent = m;
            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.textContent = t.delete;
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

    if (focusIndex) {
        const focusInp = document.getElementById(focusIndex);
        if (focusInp) focusInp.focus();
    }
}

// ===== Schedule =====
function generateSchedule() {
    const periodCount = parseInt(document.getElementById('periodCount').value, 10);
    const shiftDays = parseInt(document.getElementById('shiftDays').value, 10);
    const startDateStr = document.getElementById('startDate').value;

    if (!Number.isInteger(periodCount) || periodCount < 1) {
        alert(currentLang === "ar" ? "عدد الفترات غير صالح" : "Invalid period count"); return;
    }
    if (!Number.isInteger(shiftDays) || shiftDays < 1) {
        alert(currentLang === "ar" ? "مدة المناوبة غير صالحة" : "Invalid shift length"); return;
    }
    if (!startDateStr) {
        alert(currentLang === "ar" ? "اختر تاريخ البداية" : "Select a start date"); return;
    }
    if (teams.some(t => t.members.length === 0)) {
        alert(currentLang === "ar" ? "أضف أعضاء لكل فريق" : "Add members to each team first"); return;
    }

    scheduleData = [];
    const start = new Date(startDateStr + 'T00:00:00');
    for (let i = 0; i < periodCount; i++) {
        const s = addDays(start, i * shiftDays);
        const e = addDays(s, shiftDays - 1);
        const assignments = {};
        teams.forEach((t) => {
            const member = t.members[i % t.members.length] || '';
            assignments[t.name] = member;
        });
        scheduleData.push({ start: s, end: e, assignments });
    }
    rebuildScheduleTable();
}

function rebuildScheduleTable() {
    const t = i18n[currentLang];
    const container = document.getElementById('scheduleContainer');
    container.innerHTML = '';
    if (!scheduleData.length) return;

    const table = document.createElement('table');
    table.className = 'table';
    const thead = document.createElement('thead');
    const trHead = document.createElement('tr');

    const thDate = document.createElement('th');
    thDate.textContent = t.periodCol;
    trHead.appendChild(thDate);

    teams.forEach(team => {
        const th = document.createElement('th');
        th.textContent = team.name;
        trHead.appendChild(th);
    });

    thead.appendChild(trHead);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    scheduleData.forEach((row) => {
        const tr = document.createElement('tr');

        const tdDate = document.createElement('td');
        tdDate.textContent = formatDate(row.start) + ' - ' + formatDate(row.end);
        tr.appendChild(tdDate);

        teams.forEach((team) => {
            const td = document.createElement('td');
            const sel = document.createElement('select');
            sel.className = 'input w-full';
            const emptyOpt = document.createElement('option');
            emptyOpt.value = '';
            emptyOpt.textContent = t.selectMember;
            sel.appendChild(emptyOpt);

            team.members.forEach(m => {
                const opt = document.createElement('option');
                opt.value = m;
                opt.textContent = m;
                sel.appendChild(opt);
            });

            const currentVal = row.assignments[team.name] || '';
            sel.value = currentVal;

            sel.addEventListener('change', (e) => {
                row.assignments[team.name] = e.target.value;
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
    const t = i18n[currentLang];
    let md = t.mdHeader + "\n\n";
    const includeTeams = document.getElementById('includeTeamNames').checked;

    scheduleData.forEach(row => {
        md += `*${formatDate(row.start)} - ${formatDate(row.end)}*\n`;
        teams.forEach(team => {
            const val = row.assignments[team.name] || '';
            md += includeTeams ? `- ${val} (${team.name})\n` : `- ${val}\n`;
        });
        md += "\n";
    });

    md += "\n" + t.mdFooter;
    document.getElementById('markdownOut').value = md.trim();
}

function copyMarkdown() {
    const txt = document.getElementById('markdownOut').value || '';
    if (!txt) {
        alert(currentLang === "ar" ? 'لا يوجد نص لنسخه' : 'No text to copy');
        return;
    }
    navigator.clipboard.writeText(txt)
        .then(() => alert(currentLang === "ar" ? 'تم النسخ' : 'Copied'))
        .catch(() => alert(currentLang === "ar" ? 'تعذر النسخ' : 'Copy failed'));
}

function importMarkdown() {
  const t = i18n[currentLang];
  const md = (document.getElementById('markdownIn').value || '').trim();
  if (!md) {
    alert(currentLang === "ar" ? "الرجاء لصق Markdown أولاً" : "Please paste Markdown first");
    return;
  }

  const parsed = parseMarkdownToSchedule(md);
  if (!parsed || !parsed.periods || parsed.periods.length === 0) {
    alert(t.parseError);
    return;
  }

  const { periods, teamOrder, teamMembersMap } = parsed;

  // إذا في أسماء فرق ضمن الـ Markdown:
  if (teamOrder.length > 0) {
    // لو عدد الفرق مختلف عن الحالي — نعدل تلقائيًا
    if (teamOrder.length !== teams.length) {
      resizeTeams(teamOrder.length);
      alert(t.teamCountMismatch);
    }
    // إعادة تسمية وتعبئة الأعضاء حسب المكتشف
    teamOrder.forEach((name, i) => {
      teams[i].name = name;
      const uniq = Array.from(teamMembersMap.get(name) || []);
      teams[i].members = uniq;
    });

    // ضبط مفاتيح التعيين في كل فترة لتطابق الأسماء المُحدّثة
    scheduleData = periods.map(p => ({
      start: p.start,
      end: p.end,
      assignments: teamOrder.reduce((acc, tn, idx) => {
        acc[teams[idx].name] = p.assignments[tn] || ''; // استخدم ترتيب الفريق بعد إعادة التسمية
        return acc;
      }, {})
    }));
  } else {
    // لا توجد أسماء فرق في Markdown (سطر بدون (Team))
    // نفترض الترتيب حسب الفرق الحالية، ونبني أعضاء الفريق من القيم الموجودة
    if (teams.length === 0) {
      alert(currentLang === "ar" ? "الرجاء ضبط عدد الفرق قبل الاستيراد" : "Please set team count before import");
      return;
    }

    // جمع الأعضاء بحسب العمود
    const colMembers = Array.from({ length: teams.length }, () => new Set());

    scheduleData = []; // سنعيد بناءها الآن
    periods.forEach(p => {
      const assignments = {};
      for (let i = 0; i < teams.length; i++) {
        const teamName = teams[i].name;
        const member = (p.ordered[i] || '').trim();
        assignments[teamName] = member;
        if (member) colMembers[i].add(member);
      }
      scheduleData.push({ start: p.start, end: p.end, assignments });
    });

    // مِل أعضاء كل فريق من القيم المجمعة
    teams.forEach((t, i) => {
      t.members = Array.from(colMembers[i]);
    });
  }

  // أعِد بناء الجدول و Markdown
  renderTeamsForm();
  rebuildScheduleTable();
  buildMarkdown();
}

function parseMarkdownToSchedule(md) {
  const lines = md.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const periodHeaderRE = /^\*(\d{4}\/\d{2}\/\d{2})\s*-\s*(\d{4}\/\d{2}\/\d{2})\*\s*$/;
  const assignmentRE = /^-\s*(.+?)(?:\s*\((.+)\))?$/;

  const periods = [];
  let current = null;
  const teamOrderSet = new Set();
  const teamMembersMap = new Map(); 

  let collectingOrdered = false;

  for (const line of lines) {
    const mPeriod = line.match(periodHeaderRE);
    if (mPeriod) {
      if (current) periods.push(current);
      const start = parseYMD(mPeriod[1]);
      const end = parseYMD(mPeriod[2]);
      current = { start, end, assignments: {}, ordered: [] };
      collectingOrdered = true;
      continue;
    }

    const mAssign = line.match(assignmentRE);
    if (mAssign && current) {
      const member = (mAssign[1] || '').trim();
      const teamName = (mAssign[2] || '').trim();

      if (teamName) {
        current.assignments[teamName] = member;
        teamOrderSet.add(teamName);
        if (!teamMembersMap.has(teamName)) teamMembersMap.set(teamName, new Set());
        if (member) teamMembersMap.get(teamName).add(member);
        collectingOrdered = false; 
      } else if (collectingOrdered) {
        current.ordered.push(member);
      }
      continue;
    }
  }
  if (current) periods.push(current);

  const teamOrder = Array.from(teamOrderSet);
  return { periods, teamOrder, teamMembersMap };
}

function parseYMD(s) {
  const [y, m, d] = s.split('/').map(n => parseInt(n, 10));
  return new Date(y, m - 1, d);
}



// ===== Translate static UI =====
function translateStatic() {
    const t = i18n[currentLang];
    document.documentElement.setAttribute("lang", currentLang);
    document.documentElement.setAttribute("dir", currentLang === "ar" ? "rtl" : "ltr");

    document.getElementById('main-title').textContent = t.mainTitle;
    document.getElementById('includeTeamNamesLabel').textContent = t.includeTeamNamesLabel;
    document.getElementById('config-title').textContent = t.settings;
    document.getElementById('teams-title').textContent = t.teams;
    document.getElementById('generate-title').textContent = t.generate;
    document.querySelector('label[for="teamCount"]').textContent = t.teamCount;
    document.querySelector('label[for="periodCount"]').textContent = t.periods;
    document.querySelector('label[for="shiftDays"]').textContent = t.shiftDays;
    document.querySelector('label[for="startDate"]').textContent = t.startDate;
    document.getElementById('generateBtn').textContent = t.generateBtn;
    document.getElementById('copyBtn').textContent = t.copyBtn;
    document.getElementById('applyTeamCount').textContent = t.applyBtn;
    document.getElementById('import-title').textContent = t.importTitle;
  document.querySelector('label[for="markdownIn"]').textContent = t.importPasteLabel;
  document.getElementById('importBtn').textContent = t.importBtn;
}
