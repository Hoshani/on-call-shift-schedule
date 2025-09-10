function memberExistsInTeam(teamIndex, name) {
  const n = (name || '').trim();
  if (!n) return false;
  return state.teams[teamIndex].members.some(m => m.trim() === n);
}

function renderTeamsForm(focusId) {
  const t = i18n[state.currentLang];
  const container = document.getElementById('teamsContainer');
  container.innerHTML = '';

  state.teams.forEach((team, tIndex) => {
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
        state.teams[tIndex].name = newName;
        if (state.scheduleData.length) {
          state.scheduleData.forEach(row => {
            if (row.assignments[oldName] !== undefined) {
              row.assignments[newName] = row.assignments[oldName];
              delete row.assignments[oldName];
            } else if (!(newName in row.assignments)) {
              row.assignments[newName] = '';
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
        alert(state.currentLang === "ar" ? "هذا العضو موجود بالفعل في نفس الفريق." : "Member already exists in this team.");
        return;
      }
      state.teams[tIndex].members.push(name);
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
        state.teams[tIndex].members.splice(mIndex, 1);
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

  if (focusId) {
    const el = document.getElementById(focusId);
    if (el) el.focus();
  }
}

function rebuildScheduleTable() {
  const t = i18n[state.currentLang];
  const container = document.getElementById('scheduleContainer');
  container.innerHTML = '';
  if (!state.scheduleData.length) return;

  const table = document.createElement('table');
  table.className = 'table';
  const thead = document.createElement('thead');
  const trHead = document.createElement('tr');

  const thDate = document.createElement('th');
  thDate.textContent = t.periodCol;
  trHead.appendChild(thDate);

  state.teams.forEach(team => {
    const th = document.createElement('th');
    th.textContent = team.name;
    trHead.appendChild(th);
  });

  thead.appendChild(trHead);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  state.scheduleData.forEach((row) => {
    const tr = document.createElement('tr');

    const tdDate = document.createElement('td');
    tdDate.textContent = formatDate(row.start) + ' - ' + formatDate(row.end);
    tr.appendChild(tdDate);

    state.teams.forEach((team) => {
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

      sel.value = row.assignments[team.name] || '';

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
  const t = i18n[state.currentLang];
  let md = t.mdHeader + "\n\n";
  const includeTeams = document.getElementById('includeTeamNames').checked;

  state.scheduleData.forEach(row => {
    md += `*${formatDate(row.start)} - ${formatDate(row.end)}*\n`;
    state.teams.forEach(team => {
      const val = row.assignments[team.name] || '';
      md += includeTeams ? `- ${val} (${team.name})\n` : `- ${val}\n`;
    });
    md += "\n";
  });

  md += "\n" + t.mdFooter;
  document.getElementById('markdownOut').value = md.trim();
}

function translateStatic() {
  const t = i18n[state.currentLang];
  document.documentElement.setAttribute("lang", state.currentLang);
  document.documentElement.setAttribute("dir", state.currentLang === "ar" ? "rtl" : "ltr");

  const titleEl = document.getElementById('appTitle');
  if (titleEl) titleEl.textContent = t.mainTitle;
  const mainTitleEl = document.getElementById('main-title');
  if (mainTitleEl) mainTitleEl.textContent = t.mainTitle;

  const includeLbl = document.getElementById('includeTeamNamesLabel');
  if (includeLbl) includeLbl.textContent = t.includeTeamNamesLabel;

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

  const importTitleEl = document.getElementById('import-title');
  if (importTitleEl) importTitleEl.textContent = t.importTitle;
  const importLbl = document.querySelector('label[for="markdownIn"]');
  if (importLbl) importLbl.textContent = t.importPasteLabel;
  const importBtn = document.getElementById('importBtn');
  if (importBtn) importBtn.textContent = t.importBtn;
}
