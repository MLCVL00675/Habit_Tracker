/* ==========================================================================
   CHRONOLOG // GOALS (MONTHLY & YEARLY SUB-MENUS + SUB-GOAL LINKING)
   ========================================================================== */

import { state } from '../state.js';
import { sound, showToast, triggerConfetti, escapeHtml } from '../utils.js';
import { showConfirmDialog } from './confirmModal.js';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const MONTH_SHORT_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

function getMonthName(monthNum) {
  return MONTH_NAMES[(monthNum - 1) % 12] || 'Month';
}

function getMonthShortName(monthNum) {
  return MONTH_SHORT_NAMES[(monthNum - 1) % 12] || 'Mo';
}

let goalsFilter = 'all';
let yearlyGoalsFilter = 'all';
let goalsSubtab = 'monthly'; // 'monthly' | 'yearly'

export function setGoalsSubtab(subtab) {
  if (subtab !== 'monthly' && subtab !== 'yearly') return;
  goalsSubtab = subtab;
  applyGoalsSubtab();
}

export function renderGoalsView() {
  const monthData = state.getCurrentMonthData();
  const todos = monthData.monthlyTodos || [];
  const yearData = state.getYearData(state.currentYear);
  const yearlyGoals = yearData.yearlyGoals || [];

  // 1. Update Month/Year Selectors & Section Labels
  updatePeriodSelectors();

  // 2. Populate Parent Yearly Goal Dropdown in Monthly Goal Form
  populateParentYearlyDropdown(yearlyGoals);

  // 3. Update Theme Inputs
  updateTheme(monthData);
  updateYearlyTheme(yearData);

  // 4. Update Progress Meters & Sub-menu Badges
  updateGoalsProgress(todos);
  updateYearlyProgress(yearlyGoals);

  // 5. Render Monthly & Yearly Objectives Lists
  renderObjectivesList(todos, yearlyGoals);
  renderYearlyObjectivesList(yearlyGoals);

  // 6. Apply Active Sub-Menu View
  applyGoalsSubtab();

  // 7. Bind Forms, Period Controls, Sub-Menu & Filter Controls
  bindGoalsControls();
}

function updatePeriodSelectors() {
  const monthSelect = document.getElementById('goals-month-select');
  const yearSelect = document.getElementById('goals-year-select');
  const monthlyLabel = document.getElementById('goals-monthly-banner-label');
  const yearlyLabel = document.getElementById('goals-yearly-banner-label');

  if (monthSelect && Number(monthSelect.value) !== state.currentMonth) {
    monthSelect.value = String(state.currentMonth);
  }
  if (yearSelect) {
    const yearStr = String(state.currentYear);
    if (!Array.from(yearSelect.options).some(opt => opt.value === yearStr)) {
      const opt = document.createElement('option');
      opt.value = yearStr;
      opt.textContent = yearStr;
      yearSelect.appendChild(opt);
    }
    if (yearSelect.value !== yearStr) {
      yearSelect.value = yearStr;
    }
  }

  const monthName = getMonthName(state.currentMonth).toUpperCase();
  if (monthlyLabel) {
    monthlyLabel.textContent = `${monthName} ${state.currentYear} · THEME & GRAVITY GAINED`;
  }
  if (yearlyLabel) {
    yearlyLabel.textContent = `${state.currentYear} YEARLY VISION & NORTH STAR`;
  }
}

function populateParentYearlyDropdown(yearlyGoals) {
  const select = document.getElementById('goals-tab-parent-yearly-select');
  if (!select) return;

  const previousValue = select.value;
  const optionsHtml = [
    `<option value="">🏔️ Yearly Goal: None (Optional)</option>`,
    ...yearlyGoals.map(yg => {
      const truncated = yg.text.length > 48 ? `${yg.text.slice(0, 48)}…` : yg.text;
      return `<option value="${escapeHtml(yg.id)}">🏔️ ${escapeHtml(truncated)}</option>`;
    })
  ].join('');

  select.innerHTML = optionsHtml;

  if (previousValue && yearlyGoals.some(yg => yg.id === previousValue)) {
    select.value = previousValue;
  }
}

function updateTheme(monthData) {
  const themeInput = document.getElementById('goals-tab-theme-input');
  if (themeInput && document.activeElement !== themeInput) {
    themeInput.value = monthData.monthlyTheme || '';
  }
}

function updateYearlyTheme(yearData) {
  const yearlyThemeInput = document.getElementById('yearly-goals-theme-input');
  if (yearlyThemeInput && document.activeElement !== yearlyThemeInput) {
    yearlyThemeInput.value = yearData.yearlyTheme || '';
  }
}

function updateGoalsProgress(todos) {
  const badge = document.getElementById('goals-tab-badge');
  const submenuBadge = document.getElementById('submenu-monthly-badge');
  const subtabCount = document.getElementById('subtab-monthly-count');
  const pctVal = document.getElementById('goals-progress-pct-val');
  const barFill = document.getElementById('goals-progress-bar-fill');
  const countText = document.getElementById('goals-progress-count-text');

  const total = todos.length;
  const completed = todos.filter(t => t.completed).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  if (badge) badge.textContent = `${completed}/${total}`;
  if (submenuBadge) submenuBadge.textContent = `${completed}/${total}`;
  if (subtabCount) subtabCount.textContent = `${completed}/${total}`;
  if (pctVal) pctVal.textContent = `${pct}%`;
  if (barFill) barFill.style.width = `${pct}%`;
  if (countText) countText.textContent = `${completed} of ${total} Objectives Completed`;
}

function updateYearlyProgress(yearlyGoals) {
  const submenuBadge = document.getElementById('submenu-yearly-badge');
  const subtabCount = document.getElementById('subtab-yearly-count');
  const pctVal = document.getElementById('yearly-progress-pct-val');
  const barFill = document.getElementById('yearly-progress-bar-fill');
  const countText = document.getElementById('yearly-progress-count-text');

  const total = yearlyGoals.length;
  const completed = yearlyGoals.filter(g => g.completed).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  if (submenuBadge) submenuBadge.textContent = `${completed}/${total}`;
  if (subtabCount) subtabCount.textContent = `${completed}/${total}`;
  if (pctVal) pctVal.textContent = `${pct}%`;
  if (barFill) barFill.style.width = `${pct}%`;
  if (countText) countText.textContent = `${completed} of ${total} Yearly Goals Completed`;
}

function applyGoalsSubtab() {
  const monthlySection = document.getElementById('monthly-goals-section');
  const yearlySection = document.getElementById('yearly-goals-section');
  const monthSelectGroup = document.getElementById('goals-month-select-group');

  if (monthlySection) {
    monthlySection.style.display = goalsSubtab === 'monthly' ? '' : 'none';
  }
  if (yearlySection) {
    yearlySection.style.display = goalsSubtab === 'yearly' ? '' : 'none';
  }
  if (monthSelectGroup) {
    monthSelectGroup.style.display = goalsSubtab === 'monthly' ? '' : 'none';
  }

  document.querySelectorAll('[data-goals-subtab]').forEach(btn => {
    const isTarget = btn.getAttribute('data-goals-subtab') === goalsSubtab;
    btn.classList.toggle('active', isTarget);
    if (btn.hasAttribute('aria-selected')) {
      btn.setAttribute('aria-selected', isTarget ? 'true' : 'false');
    }
  });
}

function getLinkedMonthlySubgoals(yearlyGoalId, year) {
  const results = [];
  const prefix = `${year}-`;
  const allMonths = state.allMonthsData || {};

  for (let m = 1; m <= 12; m++) {
    const key = `${prefix}${String(m).padStart(2, '0')}`;
    const mData = allMonths[key];
    if (!mData || !Array.isArray(mData.monthlyTodos)) continue;
    mData.monthlyTodos.forEach(todo => {
      if (todo.parentYearlyGoalId === yearlyGoalId) {
        results.push({
          ...todo,
          month: m,
          monthKey: key
        });
      }
    });
  }
  return results;
}

function renderObjectivesList(todos, yearlyGoals) {
  const listContainer = document.getElementById('goals-tab-items-list');
  if (!listContainer) return;

  let filtered = todos;
  if (goalsFilter === 'pending') {
    filtered = todos.filter(t => !t.completed);
  } else if (goalsFilter === 'completed') {
    filtered = todos.filter(t => t.completed);
  }

  if (filtered.length === 0) {
    listContainer.innerHTML = `
      <li style="text-align: center; padding: 32px; color: var(--text-muted); font-size: 0.88rem;">
        No monthly goals found for this filter. Add a new objective above!
      </li>
    `;
    return;
  }

  const yearlyMap = new Map(yearlyGoals.map(yg => [yg.id, yg]));

  listContainer.innerHTML = filtered.map(item => {
    const priorityClass = `priority-${item.priority || 'med'}`;
    const priorityLabel = item.priority === 'high' ? 'High' : (item.priority === 'low' ? 'Low' : 'Med');
    const categoryIcon = getCategoryIcon(item.category);
    const parentGoal = item.parentYearlyGoalId ? yearlyMap.get(item.parentYearlyGoalId) : null;

    return `
      <li class="goal-item-card ${item.completed ? 'completed' : ''}" data-goal-id="${item.id}" data-goal-scope="monthly">
        <div class="goal-item-left">
          <input type="checkbox" class="goal-checkbox" ${item.completed ? 'checked' : ''} />
          <div class="goal-item-body">
            <span class="goal-item-text">${escapeHtml(item.text)}</span>
            <div class="goal-tags-row">
              ${item.category ? `<span class="goal-category-tag">${categoryIcon} ${item.category}</span>` : ''}
              <span class="todo-priority-tag ${priorityClass}">${priorityLabel}</span>
              ${parentGoal ? `<span class="goal-parent-link-tag" title="Linked to Yearly Goal: ${escapeHtml(parentGoal.text)}">↳ 🏔️ ${escapeHtml(parentGoal.text.length > 42 ? parentGoal.text.slice(0, 42) + '…' : parentGoal.text)}</span>` : ''}
            </div>
          </div>
        </div>
        <div class="goal-item-actions">
          <button class="goal-delete-btn" title="Delete objective">&times;</button>
        </div>
      </li>
    `;
  }).join('');

  listContainer.querySelectorAll('.goal-item-card').forEach(card => {
    const goalId = card.getAttribute('data-goal-id');
    const checkbox = card.querySelector('.goal-checkbox');
    const deleteBtn = card.querySelector('.goal-delete-btn');

    if (checkbox) {
      checkbox.addEventListener('change', () => {
        state.toggleTodo(goalId);
        const updatedMonth = state.getCurrentMonthData();
        const item = updatedMonth.monthlyTodos.find(t => t.id === goalId);
        if (item && item.completed) {
          triggerConfetti('normal');
          showToast(`Objective Completed: ${item.text.slice(0, 30)}...`, '🎯');
        }
      });
    }

    if (deleteBtn) {
      deleteBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const monthData = state.getCurrentMonthData();
        const item = monthData.monthlyTodos?.find(t => t.id === goalId);
        if (!item) {
          state.deleteTodo(goalId);
          return;
        }

        const confirmed = await showConfirmDialog({
          title: 'Delete Objective',
          badge: 'Monthly Objective',
          message: `Are you sure you want to delete this objective from your monthly roadmap?`,
          item: {
            name: item.text,
            icon: getCategoryIcon(item.category),
            category: item.category,
            badge: item.priority ? `${item.priority.toUpperCase()} PRIORITY` : null
          },
          warningNote: 'This objective will be permanently removed from this month\'s objectives list.',
          confirmText: 'Delete Objective',
          cancelText: 'Cancel',
          confirmIcon: '🗑️',
          variant: 'danger',
          icon: '🗑️'
        });

        if (confirmed) {
          state.deleteTodo(goalId);
        }
      });
    }
  });
}

function renderYearlyObjectivesList(yearlyGoals) {
  const listContainer = document.getElementById('yearly-goals-items-list');
  if (!listContainer) return;

  let filtered = yearlyGoals;
  if (yearlyGoalsFilter === 'pending') {
    filtered = yearlyGoals.filter(g => !g.completed);
  } else if (yearlyGoalsFilter === 'completed') {
    filtered = yearlyGoals.filter(g => g.completed);
  }

  if (filtered.length === 0) {
    listContainer.innerHTML = `
      <li style="text-align: center; padding: 32px; color: var(--text-muted); font-size: 0.88rem;">
        No yearly goals found for ${state.currentYear}. Add an annual milestone above!
      </li>
    `;
    return;
  }

  listContainer.innerHTML = filtered.map(item => {
    const priorityClass = `priority-${item.priority || 'med'}`;
    const priorityLabel = item.priority === 'high' ? 'High' : (item.priority === 'low' ? 'Low' : 'Med');
    const categoryIcon = getCategoryIcon(item.category);
    const linkedSubgoals = getLinkedMonthlySubgoals(item.id, state.currentYear);
    const subCompleted = linkedSubgoals.filter(s => s.completed).length;

    const subgoalsHtml = linkedSubgoals.length > 0 ? `
      <div class="yearly-subgoals-list">
        ${linkedSubgoals.map(sub => `
          <div class="yearly-subgoal-row ${sub.completed ? 'completed' : ''}" data-subgoal-id="${sub.id}" data-subgoal-month="${sub.month}">
            <input type="checkbox" class="yearly-subgoal-checkbox" ${sub.completed ? 'checked' : ''} />
            <span class="yearly-subgoal-month-badge">${getMonthShortName(sub.month)}</span>
            <span class="yearly-subgoal-text">${escapeHtml(sub.text)}</span>
          </div>
        `).join('')}
      </div>
    ` : '';

    return `
      <li class="goal-item-card yearly-goal-card ${item.completed ? 'completed' : ''}" data-goal-id="${item.id}" data-goal-scope="yearly">
        <div class="yearly-goal-main-row">
          <div class="goal-item-left">
            <input type="checkbox" class="goal-checkbox" ${item.completed ? 'checked' : ''} />
            <div class="goal-item-body">
              <span class="goal-item-text">${escapeHtml(item.text)}</span>
              <div class="goal-tags-row">
                ${item.category ? `<span class="goal-category-tag">${categoryIcon} ${item.category}</span>` : ''}
                <span class="todo-priority-tag ${priorityClass}">${priorityLabel}</span>
                ${linkedSubgoals.length > 0 ? `<span class="goal-subgoals-count-tag">🔗 ${subCompleted}/${linkedSubgoals.length} Monthly Sub-goals</span>` : ''}
              </div>
            </div>
          </div>
          <div class="goal-item-actions">
            <button class="goal-delete-btn" title="Delete yearly goal">&times;</button>
          </div>
        </div>
        ${subgoalsHtml}
      </li>
    `;
  }).join('');

  // Yearly goal checkbox & delete handlers
  listContainer.querySelectorAll('.yearly-goal-card').forEach(card => {
    const goalId = card.getAttribute('data-goal-id');
    const checkbox = card.querySelector('.yearly-goal-main-row > .goal-item-left > .goal-checkbox');
    const deleteBtn = card.querySelector('.goal-delete-btn');

    if (checkbox) {
      checkbox.addEventListener('change', () => {
        state.toggleYearlyGoal(goalId, state.currentYear);
        const updatedYear = state.getYearData(state.currentYear);
        const item = updatedYear.yearlyGoals.find(g => g.id === goalId);
        if (item && item.completed) {
          triggerConfetti('epic');
          showToast(`Yearly Milestone Completed: ${item.text.slice(0, 30)}...`, '🏔️');
        }
      });
    }

    if (deleteBtn) {
      deleteBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const yearData = state.getYearData(state.currentYear);
        const item = yearData.yearlyGoals?.find(g => g.id === goalId);
        if (!item) {
          state.deleteYearlyGoal(goalId, state.currentYear);
          return;
        }

        const confirmed = await showConfirmDialog({
          title: 'Delete Yearly Goal',
          badge: `${state.currentYear} Annual Milestone`,
          message: `Are you sure you want to delete this objective from your ${state.currentYear} yearly roadmap?`,
          item: {
            name: item.text,
            icon: getCategoryIcon(item.category),
            category: item.category,
            badge: item.priority ? `${item.priority.toUpperCase()} PRIORITY` : null
          },
          warningNote: `This objective will be permanently removed from your ${state.currentYear} yearly goals.`,
          confirmText: 'Delete Yearly Goal',
          cancelText: 'Cancel',
          confirmIcon: '🗑️',
          variant: 'danger',
          icon: '🗑️'
        });

        if (confirmed) {
          state.deleteYearlyGoal(goalId, state.currentYear);
        }
      });
    }
  });

  // Linked Monthly Sub-goal toggle directly from Yearly Goals view
  listContainer.querySelectorAll('.yearly-subgoal-row').forEach(row => {
    const subId = row.getAttribute('data-subgoal-id');
    const subMonth = parseInt(row.getAttribute('data-subgoal-month'), 10);
    const subCheckbox = row.querySelector('.yearly-subgoal-checkbox');

    if (subCheckbox && subId && !Number.isNaN(subMonth)) {
      subCheckbox.addEventListener('change', () => {
        const key = `${state.currentYear}-${String(subMonth).padStart(2, '0')}`;
        const mData = state.allMonthsData[key];
        if (!mData || !Array.isArray(mData.monthlyTodos)) return;
        const todo = mData.monthlyTodos.find(t => t.id === subId);
        if (todo) {
          todo.completed = !todo.completed;
          if (todo.completed) {
            sound.playCheck();
            triggerConfetti('normal');
            showToast(`Sub-goal Completed (${getMonthShortName(subMonth)}): ${todo.text.slice(0, 26)}...`, '🎯');
          }
          state.saveToStorage();
          state.notify();
        }
      });
    }
  });
}

function getCategoryIcon(category) {
  if (!category) return '🎯';
  const map = {
    tech: '🚀',
    discipline: '⚡',
    physical: '🏋️',
    learning: '📖',
    spiritual: '🧘'
  };
  return map[category] || '🎯';
}

function bindGoalsControls() {
  const monthSelect = document.getElementById('goals-month-select');
  const yearSelect = document.getElementById('goals-year-select');
  const subtabBtns = document.querySelectorAll('[data-goals-subtab]');
  const themeInput = document.getElementById('goals-tab-theme-input');
  const yearlyThemeInput = document.getElementById('yearly-goals-theme-input');
  const addForm = document.getElementById('goals-tab-add-form');
  const yearlyAddForm = document.getElementById('yearly-goals-add-form');
  const filterBtns = document.querySelectorAll('.goal-filter-btn');
  const yearlyFilterBtns = document.querySelectorAll('.yearly-goal-filter-btn');

  if (monthSelect && !monthSelect._hasGoalsListener) {
    monthSelect.addEventListener('change', (e) => {
      const selectedMonth = parseInt(e.target.value, 10);
      if (!Number.isNaN(selectedMonth)) {
        state.setMonth(state.currentYear, selectedMonth);
        sound.playPop();
      }
    });
    monthSelect._hasGoalsListener = true;
  }

  if (yearSelect && !yearSelect._hasGoalsListener) {
    yearSelect.addEventListener('change', (e) => {
      const selectedYear = parseInt(e.target.value, 10);
      if (!Number.isNaN(selectedYear)) {
        state.setMonth(selectedYear, state.currentMonth);
        sound.playPop();
      }
    });
    yearSelect._hasGoalsListener = true;
  }

  subtabBtns.forEach(btn => {
    if (!btn._hasSubtabListener) {
      btn.addEventListener('click', (e) => {
        const subtab = btn.getAttribute('data-goals-subtab');
        if (!subtab) return;
        goalsSubtab = subtab;

        // If clicked from top nav dropdown, activate goals-tab as well
        if (btn.classList.contains('tab-submenu-item')) {
          e.stopPropagation();
          const goalsTabBtn = document.getElementById('goals-main-tab-btn');
          if (goalsTabBtn && !goalsTabBtn.classList.contains('active')) {
            goalsTabBtn.click();
          }
        }

        applyGoalsSubtab();
        sound.playPop();
      });
      btn._hasSubtabListener = true;
    }
  });

  if (themeInput && !themeInput._hasGoalsListener) {
    themeInput.addEventListener('input', (e) => {
      state.updateMonthlyTheme(e.target.value);
    });
    themeInput._hasGoalsListener = true;
  }

  if (yearlyThemeInput && !yearlyThemeInput._hasGoalsListener) {
    yearlyThemeInput.addEventListener('input', (e) => {
      state.updateYearlyTheme(e.target.value, state.currentYear);
    });
    yearlyThemeInput._hasGoalsListener = true;
  }

  if (addForm && !addForm._hasGoalsListener) {
    addForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const textField = document.getElementById('goals-tab-input-text');
      const catSelect = document.getElementById('goals-tab-category-select');
      const prioritySelect = document.getElementById('goals-tab-priority-select');
      const parentSelect = document.getElementById('goals-tab-parent-yearly-select');

      if (textField && textField.value.trim()) {
        const text = textField.value.trim();
        const category = catSelect ? catSelect.value : 'tech';
        const priority = prioritySelect ? prioritySelect.value : 'med';
        const parentYearlyGoalId = parentSelect && parentSelect.value ? parentSelect.value : null;

        const monthData = state.getCurrentMonthData();
        if (!monthData.monthlyTodos) monthData.monthlyTodos = [];
        monthData.monthlyTodos.push({
          id: 'todo-' + Date.now(),
          text,
          category,
          priority,
          parentYearlyGoalId,
          completed: false
        });
        state.saveToStorage();
        state.notify();
        textField.value = '';
        sound.playCheck();
        showToast(`Added ${getMonthName(state.currentMonth)} Goal!`, '🎯');
      }
    });
    addForm._hasGoalsListener = true;
  }

  if (yearlyAddForm && !yearlyAddForm._hasGoalsListener) {
    yearlyAddForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const textField = document.getElementById('yearly-goals-input-text');
      const catSelect = document.getElementById('yearly-goals-category-select');
      const prioritySelect = document.getElementById('yearly-goals-priority-select');

      if (textField && textField.value.trim()) {
        const text = textField.value.trim();
        const category = catSelect ? catSelect.value : 'tech';
        const priority = prioritySelect ? prioritySelect.value : 'med';

        state.addYearlyGoal(text, category, priority, state.currentYear);
        textField.value = '';
        sound.playCheck();
        showToast(`Added ${state.currentYear} Yearly Goal!`, '🏔️');
      }
    });
    yearlyAddForm._hasGoalsListener = true;
  }

  filterBtns.forEach(btn => {
    if (!btn._hasListener) {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        goalsFilter = btn.getAttribute('data-goal-filter') || 'all';
        renderGoalsView();
      });
      btn._hasListener = true;
    }
  });

  yearlyFilterBtns.forEach(btn => {
    if (!btn._hasListener) {
      btn.addEventListener('click', () => {
        yearlyFilterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        yearlyGoalsFilter = btn.getAttribute('data-yearly-goal-filter') || 'all';
        renderGoalsView();
      });
      btn._hasListener = true;
    }
  });
}
