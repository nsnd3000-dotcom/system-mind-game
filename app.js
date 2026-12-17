(function () {
  'use strict';

  const DATA = window.GAME_DATA;
  const STORAGE_KEY = 'system_mind_game_v1';
  const THEME_KEY = 'system_mind_game_theme';
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

  // ===== State =====
  let state = loadState();
  let selectedColorHex = getNextUnusedColor();
  let activeMemberId = null;
  let currentQIndex = 0;
  let selectedCompareIds = new Set();
  let matrixFilter = 'all';
  let autoAdvanceTimer = null;

  // ===== DOM Helpers =====
  const $ = (id) => document.getElementById(id);

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.members)) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('读取本地存档失败，将初始化新存档', e);
    }
    return { version: 1, members: [] };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      showToast('本地存储空间不足，建议先导出 JSON 备份');
    }
  }

  function getNextUnusedColor() {
    const used = new Set(state.members.map((m) => m.color));
    const unused = DATA.palette.find((c) => !used.has(c.hex));
    return unused ? unused.hex : DATA.palette[state.members.length % DATA.palette.length].hex;
  }

  function getCompletedMembers() {
    const total = DATA.questions.length;
    return state.members.filter((m) => Object.keys(m.answers || {}).length >= total);
  }

  function getMemberById(id) {
    return state.members.find((m) => m.id === id) || null;
  }

  // Deterministic PRNG for stable option order per (memberId, questionId)
  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function getShuffledOptions(memberId, question) {
    const arr = question.options.map((opt, idx) => ({ ...opt, origIdx: idx }));
    let seed = hashSeed(`${memberId}::q${question.id}`);
    for (let i = arr.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // ===== Toast =====
  let toastTimer = null;
  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  // ===== Theme =====
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || 'light';
    applyTheme(saved);
  }

  function applyTheme(theme) {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      $('btnToggleTheme').textContent = '浅色纸面';
    } else {
      document.documentElement.removeAttribute('data-theme');
      $('btnToggleTheme').textContent = '暗色模式';
    }
    localStorage.setItem(THEME_KEY, theme);
  }

  // ===== View Switching =====
  const VIEWS = ['view-chapters', 'view-hub', 'view-quiz', 'view-complete', 'view-compare'];

  function showView(viewId) {
    clearTimeout(autoAdvanceTimer);
    VIEWS.forEach((id) => {
      $(id).classList.toggle('hidden', id !== viewId);
    });
    window.scrollTo({ top: 0, behavior: 'instant' });

    if (viewId === 'view-chapters') renderChapters();
    if (viewId === 'view-hub') renderHub();
    if (viewId === 'view-quiz') renderQuizQuestion();
    if (viewId === 'view-complete') renderComplete();
    if (viewId === 'view-compare') renderCompare();
  }

  // ===== View 1: Chapters =====
  function renderChapters() {
    const totalMembers = state.members.length;
    const completedCount = getCompletedMembers().length;
    const pill = $('ch1StatusPill');
    const quickBtn = $('btnQuickCompare');

    if (totalMembers === 0) {
      pill.textContent = '尚未记录';
    } else if (completedCount === totalMembers) {
      pill.textContent = `已完成 ${completedCount} 位成员`;
    } else {
      pill.textContent = `已完成 ${completedCount} 位 · 暂存 ${totalMembers - completedCount} 位`;
    }

    quickBtn.classList.toggle('hidden', completedCount === 0);
  }

  // ===== View 2: Chapter 1 Hub =====
  function renderColorPicker() {
    const wrap = $('colorPicker');
    wrap.innerHTML = '';
    DATA.palette.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'color-swatch' + (c.hex === selectedColorHex ? ' selected' : '');
      btn.style.backgroundColor = c.hex;
      btn.title = c.name;
      btn.setAttribute('aria-label', c.name);
      btn.setAttribute('aria-checked', c.hex === selectedColorHex ? 'true' : 'false');
      btn.addEventListener('click', () => {
        selectedColorHex = c.hex;
        renderColorPicker();
      });
      wrap.appendChild(btn);
    });
  }

  function renderHub() {
    selectedColorHex = getNextUnusedColor();
    renderColorPicker();

    const listEl = $('memberList');
    const totalQ = DATA.questions.length;
    const completed = getCompletedMembers();

    $('memberCountTag').textContent = `${state.members.length} 位`;

    if (state.members.length === 0) {
      listEl.innerHTML = '<div class="empty-state">还没有成员记录。<br>在左侧输入第一位成员的名字开始吧。</div>';
    } else {
      listEl.innerHTML = '';
      state.members.forEach((m) => {
        const answeredCount = Object.keys(m.answers || {}).length;
        const isDone = answeredCount >= totalQ;

        const row = document.createElement('div');
        row.className = 'member-row';

        const info = document.createElement('div');
        info.className = 'member-info';
        info.innerHTML = `
          <span class="color-dot" style="background-color:${escapeHtml(m.color)}"></span>
          <div style="min-width:0">
            <div class="member-name">${escapeHtml(m.name)}</div>
            <div class="member-status">${isDone ? `已完成 ${totalQ}/${totalQ}` : `暂存中 ${answeredCount}/${totalQ}`}</div>
          </div>
        `;

        const actions = document.createElement('div');
        actions.className = 'member-row-actions';

        const actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.className = isDone ? 'btn-ghost btn-xs' : 'btn-secondary btn-xs';
        actionBtn.textContent = isDone ? '重答' : '继续答题';
        actionBtn.addEventListener('click', () => {
          if (isDone) {
            if (!confirm(`确定要清空「${m.name}」的现有记录并重新作答吗？`)) return;
            m.answers = {};
            m.lastIndex = 0;
            m.updatedAt = Date.now();
            saveState();
          }
          startQuizForMember(m.id);
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn-link-danger';
        delBtn.textContent = '删除';
        delBtn.addEventListener('click', () => {
          if (!confirm(`确定要删除成员「${m.name}」的记录吗？此操作不可撤销。`)) return;
          state.members = state.members.filter((item) => item.id !== m.id);
          selectedCompareIds.delete(m.id);
          saveState();
          renderHub();
          showToast(`已删除「${m.name}」`);
        });

        actions.appendChild(actionBtn);
        actions.appendChild(delBtn);
        row.appendChild(info);
        row.appendChild(actions);
        listEl.appendChild(row);
      });
    }

    const compareBtn = $('btnGoCompare');
    compareBtn.disabled = completed.length === 0;
    if (completed.length === 0) {
      compareBtn.textContent = '查看对比结果';
      $('compareHint').textContent = '至少有 1 位成员完成全部 14 题后可查看图谱；2 位及以上可互相对比。';
    } else if (completed.length === 1) {
      compareBtn.textContent = `查看「${completed[0].name}」的图谱`;
      $('compareHint').textContent = '已有 1 位成员完成。再增加 1 位成员即可生成多人叠加对比图。';
    } else {
      compareBtn.textContent = `查看 ${completed.length} 位成员的对比结果`;
      $('compareHint').textContent = '进入后可自由勾选任意成员，单独查看或互相对比。';
    }
  }

  function startQuizForMember(memberId) {
    const member = getMemberById(memberId);
    if (!member) return;
    activeMemberId = member.id;

    // Jump to first unanswered question, or saved lastIndex
    const firstUnanswered = DATA.questions.findIndex((q) => !member.answers[q.id]);
    if (firstUnanswered !== -1) {
      currentQIndex = firstUnanswered;
    } else {
      currentQIndex = Math.min(member.lastIndex || 0, DATA.questions.length - 1);
    }
    showView('view-quiz');
  }

  // ===== View 3: Quiz =====
  function renderQuizQuestion() {
    const member = getMemberById(activeMemberId);
    if (!member) {
      showView('view-hub');
      return;
    }

    const total = DATA.questions.length;
    const q = DATA.questions[currentQIndex];
    const currentAns = member.answers[q.id] || null;
    const answeredCount = Object.keys(member.answers).length;

    $('quizMemberDot').style.backgroundColor = member.color;
    $('quizMemberName').textContent = member.name;
    $('quizSectionTag').textContent = q.chartLabel;
    $('quizCounter').textContent = `${String(currentQIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    $('quizProgressFill').style.width = `${((currentQIndex + 1) / total) * 100}%`;

    $('quizQuestionNumber').textContent = `Q${String(q.id).padStart(2, '0')} · ${q.chartLabel}`;
    $('quizQuestionPrompt').textContent = q.prompt;

    const optionsWrap = $('quizOptionsGrid');
    optionsWrap.innerHTML = '';

    const shuffled = getShuffledOptions(member.id, q);
    shuffled.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = currentAns && currentAns.dim === opt.dim;
      btn.className = 'option-card' + (isSelected ? ' selected' : '');
      btn.innerHTML = `
        <span class="option-letter">${LETTERS[idx]}</span>
        <span>${escapeHtml(opt.text)}</span>
      `;
      btn.addEventListener('click', () => {
        const hadAnswerBefore = Boolean(member.answers[q.id]);
        member.answers[q.id] = { dim: opt.dim, text: opt.text };
        member.lastIndex = currentQIndex;
        member.updatedAt = Date.now();
        saveState();

        // Update UI immediately
        renderQuizQuestion();
        $('quizAutosaveNote').textContent = `已暂存（已完成 ${Object.keys(member.answers).length}/${total} 题）`;

        // Smoothly advance on fresh selection if not last question
        if (!hadAnswerBefore && currentQIndex < total - 1) {
          clearTimeout(autoAdvanceTimer);
          autoAdvanceTimer = setTimeout(() => {
            currentQIndex++;
            renderQuizQuestion();
          }, 180);
        }
      });
      optionsWrap.appendChild(btn);
    });

    $('btnPrevQ').disabled = currentQIndex === 0;
    const nextBtn = $('btnNextQ');
    if (currentQIndex === total - 1) {
      nextBtn.textContent = answeredCount >= total ? '完成并保存 ✓' : '还有未答题目';
      nextBtn.disabled = answeredCount < total;
    } else {
      nextBtn.textContent = '下一题 →';
      nextBtn.disabled = !member.answers[q.id];
    }

    $('quizAutosaveNote').textContent = `已自动保存（${answeredCount}/${total}）`;
  }

  // ===== Scoring & Geometry =====
  function computeMemberScores(member) {
    const scores = {
      perception: {},
      stance: {}
    };
    DATA.charts.perception.axes.forEach((a) => (scores.perception[a.key] = 0));
    DATA.charts.stance.axes.forEach((a) => (scores.stance[a.key] = 0));

    DATA.questions.forEach((q) => {
      const ans = member.answers && member.answers[q.id];
      if (ans && scores[q.chart] && typeof scores[q.chart][ans.dim] === 'number') {
        scores[q.chart][ans.dim] += 1;
      }
    });
    return scores;
  }

  function getAxisPoints(cx, cy, radius, count) {
    const pts = [];
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
      pts.push({
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
        angle
      });
    }
    return pts;
  }

  function renderRadarSvg(containerEl, chartId, members) {
    const chartMeta = DATA.charts[chartId];
    const axes = chartMeta.axes;
    const n = axes.length;

    const width = 400;
    const height = 340;
    const cx = width / 2;
    const cy = height / 2 + 4;
    const radius = 112;

    // Determine adaptive max scale (minimum 3 so shapes stay clear)
    let maxVal = 3;
    const memberScoresList = members.map((m) => {
      const sc = computeMemberScores(m)[chartId];
      axes.forEach((a) => {
        if (sc[a.key] > maxVal) maxVal = sc[a.key];
      });
      return { member: m, scores: sc };
    });

    const ringCount = maxVal <= 4 ? maxVal : 4;
    const styles = getComputedStyle(document.documentElement);
    const gridColor = styles.getPropertyValue('--grid-line').trim() || '#e2ddd4';
    const borderColor = styles.getPropertyValue('--border').trim() || '#dcd7ce';
    const inkMuted = styles.getPropertyValue('--ink-muted').trim() || '#6b6760';
    const inkFaint = styles.getPropertyValue('--ink-faint').trim() || '#9b968e';

    let svg = `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(chartMeta.title)}六边形图">`;

    // Concentric hexagon rings
    for (let r = 1; r <= ringCount; r++) {
      const rr = (radius * r) / ringCount;
      const pts = getAxisPoints(cx, cy, rr, n);
      const ptsStr = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const stroke = r === ringCount ? borderColor : gridColor;
      svg += `<polygon points="${ptsStr}" fill="none" stroke="${stroke}" stroke-width="${r === ringCount ? 1.2 : 1}" />`;

      // Scale tick on top axis
      const tickVal = Math.round((maxVal * r) / ringCount * 10) / 10;
      const tickLabel = Number.isInteger(tickVal) ? String(tickVal) : tickVal.toFixed(1);
      svg += `<text x="${(cx + 5).toFixed(1)}" y="${(cy - rr + 11).toFixed(1)}" font-size="9" fill="${inkFaint}" font-family="monospace">${tickLabel}</text>`;
    }

    // Spokes & axis labels
    const outerPts = getAxisPoints(cx, cy, radius, n);
    const labelPts = getAxisPoints(cx, cy, radius + 24, n);

    outerPts.forEach((p, i) => {
      svg += `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="${gridColor}" stroke-width="1" />`;

      const lp = labelPts[i];
      let anchor = 'middle';
      let dx = 0;
      if (Math.cos(lp.angle) > 0.25) {
        anchor = 'start';
        dx = -2;
      } else if (Math.cos(lp.angle) < -0.25) {
        anchor = 'end';
        dx = 2;
      }
      let dy = 4;
      if (Math.sin(lp.angle) < -0.8) dy = 0;
      if (Math.sin(lp.angle) > 0.8) dy = 10;

      svg += `<text x="${(lp.x + dx).toFixed(1)}" y="${(lp.y + dy).toFixed(1)}" text-anchor="${anchor}" font-size="12.5" font-weight="500" fill="${inkMuted}">${escapeHtml(axes[i].label)}</text>`;
    });

    // Member polygons
    if (memberScoresList.length === 0) {
      svg += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="13" fill="${inkFaint}">请勾选至少一位成员</text>`;
    } else {
      memberScoresList.forEach(({ member, scores }) => {
        const polyPts = axes.map((a, i) => {
          const val = scores[a.key] || 0;
          const ratio = maxVal > 0 ? val / maxVal : 0;
          // Give 0 a tiny visible center offset (0.04) so polygon shape remains crisp
          const effR = radius * Math.max(ratio, 0.04);
          const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
          return {
            x: cx + effR * Math.cos(angle),
            y: cy + effR * Math.sin(angle),
            val
          };
        });

        const ptsStr = polyPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
        svg += `<polygon points="${ptsStr}" fill="${escapeHtml(member.color)}" fill-opacity="0.14" stroke="${escapeHtml(member.color)}" stroke-width="2.2" stroke-linejoin="round" />`;

        polyPts.forEach((p) => {
          if (p.val > 0) {
            svg += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.4" fill="${escapeHtml(member.color)}" />`;
          }
        });
      });
    }

    svg += '</svg>';
    containerEl.innerHTML = svg;
  }

  // ===== View 4: Complete Preview =====
  function renderComplete() {
    const member = getMemberById(activeMemberId);
    if (!member) {
      showView('view-hub');
      return;
    }
    $('completeMemberDot').style.backgroundColor = member.color;
    $('completeMemberName').textContent = member.name;

    renderRadarSvg($('completeRadarPerception'), 'perception', [member]);
    renderRadarSvg($('completeRadarStance'), 'stance', [member]);
  }

  // ===== View 5: Compare =====
  function ensureCompareSelection() {
    const completed = getCompletedMembers();
    const validIds = new Set(completed.map((m) => m.id));
    // Remove stale IDs
    Array.from(selectedCompareIds).forEach((id) => {
      if (!validIds.has(id)) selectedCompareIds.delete(id);
    });
    // Default select all completed members if none selected yet
    if (selectedCompareIds.size === 0 && completed.length > 0) {
      completed.forEach((m) => selectedCompareIds.add(m.id));
    }
  }

  function renderCompare() {
    const completed = getCompletedMembers();
    if (completed.length === 0) {
      showToast('还没有已完成的成员记录');
      showView('view-hub');
      return;
    }

    ensureCompareSelection();
    renderComparePills(completed);

    const activeMembers = completed.filter((m) => selectedCompareIds.has(m.id));
    renderRadarSvg($('compareRadarPerception'), 'perception', activeMembers);
    renderRadarSvg($('compareRadarStance'), 'stance', activeMembers);
    renderScoreTable($('scoreTablePerception'), 'perception', activeMembers);
    renderScoreTable($('scoreTableStance'), 'stance', activeMembers);
    renderInsights(activeMembers);
    renderAnswerMatrix(activeMembers);
  }

  function renderComparePills(completed) {
    const wrap = $('compareMemberPills');
    wrap.innerHTML = '';
    completed.forEach((m) => {
      const isSelected = selectedCompareIds.has(m.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'member-pill-toggle' + (isSelected ? ' active' : '');
      btn.innerHTML = `
        <span class="color-dot" style="background-color:${escapeHtml(m.color)}"></span>
        <span>${escapeHtml(m.name)}</span>
      `;
      btn.addEventListener('click', () => {
        if (selectedCompareIds.has(m.id)) {
          selectedCompareIds.delete(m.id);
        } else {
          selectedCompareIds.add(m.id);
        }
        renderCompare();
      });
      wrap.appendChild(btn);
    });
  }

  function renderScoreTable(wrapEl, chartId, members) {
    if (members.length === 0) {
      wrapEl.innerHTML = '';
      return;
    }
    const axes = DATA.charts[chartId].axes;
    let html = '<table class="score-table"><thead><tr><th>成员</th>';
    axes.forEach((a) => {
      html += `<th>${escapeHtml(a.label)}</th>`;
    });
    html += '</tr></thead><tbody>';

    members.forEach((m) => {
      const sc = computeMemberScores(m)[chartId];
      const maxForMember = Math.max(...axes.map((a) => sc[a.key]));
      html += `<tr><td><span class="td-member"><span class="color-dot" style="background-color:${escapeHtml(m.color)}"></span>${escapeHtml(m.name)}</span></td>`;
      axes.forEach((a) => {
        const v = sc[a.key];
        const cls = v === 0 ? 'score-zero' : (v === maxForMember && v > 0 ? 'score-hi' : '');
        html += `<td class="${cls}">${v}</td>`;
      });
      html += '</tr>';
    });

    html += '</tbody></table>';
    wrapEl.innerHTML = html;
  }

  function getTopDimensions(scoresObj) {
    const entries = Object.entries(scoresObj);
    const max = Math.max(...entries.map(([, v]) => v));
    if (max <= 0) return '均衡';
    return entries
      .filter(([, v]) => v === max)
      .map(([k]) => k)
      .join(' / ');
  }

  function renderInsights(members) {
    const grid = $('insightsGrid');
    if (members.length === 0) {
      grid.innerHTML = '<div class="insight-card"><div class="insight-label">提示</div><div class="insight-value">未勾选成员</div><p class="insight-desc">在上方勾选成员即可查看对比分析。</p></div>';
      return;
    }

    if (members.length === 1) {
      const m = members[0];
      const sc = computeMemberScores(m);
      grid.innerHTML = `
        <div class="insight-card">
          <div class="insight-label">感知底色倾向</div>
          <div class="insight-value">${escapeHtml(getTopDimensions(sc.perception))}</div>
          <p class="insight-desc">${escapeHtml(m.name)} 在「感知与思维」8 题中最常落在这个方向。</p>
        </div>
        <div class="insight-card">
          <div class="insight-label">立场与社会化倾向</div>
          <div class="insight-value">${escapeHtml(getTopDimensions(sc.stance))}</div>
          <p class="insight-desc">${escapeHtml(m.name)} 在面对规则、善恶与他人的 6 道抉择题中偏向于此。</p>
        </div>
        <div class="insight-card">
          <div class="insight-label">多人对比</div>
          <div class="insight-value">等待更多成员</div>
          <p class="insight-desc">回到第一章让另一位成员作答后，这里会自动展示成员间的重合度与反差。</p>
        </div>
      `;
      return;
    }

    // Pairwise similarity across all 14 questions
    const totalQ = DATA.questions.length;
    let bestPair = null;
    let diffPair = null;

    for (let i = 0; i < members.length; i++) {
      for (let j = i + 1; j < members.length; j++) {
        let same = 0;
        DATA.questions.forEach((q) => {
          const a1 = members[i].answers[q.id];
          const a2 = members[j].answers[q.id];
          if (a1 && a2 && a1.dim === a2.dim) same++;
        });
        const rate = Math.round((same / totalQ) * 100);
        const pairObj = { a: members[i], b: members[j], same, rate };
        if (!bestPair || pairObj.same > bestPair.same) bestPair = pairObj;
        if (!diffPair || pairObj.same < diffPair.same) diffPair = pairObj;
      }
    }

    // Consensus & divergence counts
    let consensusCount = 0;
    let maxUniqueQ = null;
    let maxUniqueCount = 0;

    DATA.questions.forEach((q) => {
      const dims = new Set(members.map((m) => m.answers[q.id]?.dim).filter(Boolean));
      if (dims.size === 1) consensusCount++;
      if (dims.size > maxUniqueCount) {
        maxUniqueCount = dims.size;
        maxUniqueQ = q;
      }
    });

    grid.innerHTML = `
      <div class="insight-card">
        <div class="insight-label">视角最接近</div>
        <div class="insight-value">${escapeHtml(bestPair.a.name)} &amp; ${escapeHtml(bestPair.b.name)}</div>
        <p class="insight-desc">14 题中有 ${bestPair.same} 题选择了相同方向（重合度 ${bestPair.rate}%）。</p>
      </div>
      <div class="insight-card">
        <div class="insight-label">思维反差最大</div>
        <div class="insight-value">${escapeHtml(diffPair.a.name)} &amp; ${escapeHtml(diffPair.b.name)}</div>
        <p class="insight-desc">仅有 ${diffPair.same} 题选择一致（重合度 ${diffPair.rate}%），看世界的方式很不一样。</p>
      </div>
      <div class="insight-card">
        <div class="insight-label">全员共识 / 最大分歧</div>
        <div class="insight-value">一致 ${consensusCount} 题 · 分歧 ${totalQ - consensusCount} 题</div>
        <p class="insight-desc">${
          maxUniqueQ && maxUniqueCount > 1
            ? `分化最明显的是 Q${maxUniqueQ.id}（出现了 ${maxUniqueCount} 种不同视角）。`
            : '当前勾选的成员在所有题目上都惊人地一致。'
        }</p>
      </div>
    `;
  }

  function renderAnswerMatrix(members) {
    const wrap = $('answerMatrix');
    if (members.length === 0) {
      wrap.innerHTML = '<div class="empty-state">请先勾选至少一位成员。</div>';
      return;
    }

    const filteredQs = DATA.questions.filter((q) => {
      if (matrixFilter === 'all' || members.length < 2) return true;
      const dims = new Set(members.map((m) => m.answers[q.id]?.dim).filter(Boolean));
      return matrixFilter === 'same' ? dims.size === 1 : dims.size > 1;
    });

    if (filteredQs.length === 0) {
      wrap.innerHTML = '<div class="empty-state">当前筛选条件下没有对应的题目。</div>';
      return;
    }

    wrap.innerHTML = '';
    filteredQs.forEach((q) => {
      const dims = new Set(members.map((m) => m.answers[q.id]?.dim).filter(Boolean));
      const badgeText =
        members.length < 2
          ? q.chartLabel
          : dims.size === 1
            ? `${q.chartLabel} · 全员一致`
            : `${q.chartLabel} · ${dims.size} 种视角`;

      const card = document.createElement('div');
      card.className = 'matrix-q-card';

      let itemsHtml = '';
      members.forEach((m) => {
        const ans = m.answers[q.id];
        if (!ans) return;
        itemsHtml += `
          <div class="matrix-ans-item" style="border-left-color:${escapeHtml(m.color)}">
            <div class="matrix-ans-head">
              <span class="matrix-ans-name" style="color:${escapeHtml(m.color)}">${escapeHtml(m.name)}</span>
              <span class="matrix-ans-dim">${escapeHtml(ans.dim)}</span>
            </div>
            <div class="matrix-ans-text">${escapeHtml(ans.text)}</div>
          </div>
        `;
      });

      card.innerHTML = `
        <div class="matrix-q-top">
          <h3 class="matrix-q-title">Q${String(q.id).padStart(2, '0')}. ${escapeHtml(q.prompt)}</h3>
          <span class="matrix-q-badge">${escapeHtml(badgeText)}</span>
        </div>
        <div class="matrix-answers">${itemsHtml}</div>
      `;
      wrap.appendChild(card);
    });
  }

  // ===== High-Res PNG Export (Canvas, Flat Print Style, Zero Gradients) =====
  function exportComparisonPng() {
    const completed = getCompletedMembers();
    const members = completed.filter((m) => selectedCompareIds.has(m.id));
    if (members.length === 0) {
      showToast('请至少勾选一位成员再导出');
      return;
    }

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const colors = isDark
      ? {
          bg: '#161513',
          card: '#1F1E1B',
          ink: '#ECE9E2',
          muted: '#9E9990',
          faint: '#6F6A62',
          border: '#36332E',
          grid: '#312E29'
        }
      : {
          bg: '#F6F4EF',
          card: '#FFFFFF',
          ink: '#1C1B19',
          muted: '#6B6760',
          faint: '#9B968E',
          border: '#DCD7CE',
          grid: '#E5E0D7'
        };

    const W = 1600;
    const H = 980;
    const scale = 2; // Retina crispness
    const canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    // Flat paper background
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, W, H);

    // Outer frame border
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    // Header
    ctx.fillStyle = colors.muted;
    ctx.font = '500 16px ui-monospace, Consolas, monospace';
    ctx.fillText('SYSTEM ARCHIVE · CHAPTER 01', 76, 86);

    ctx.fillStyle = colors.ink;
    ctx.font = '600 36px "Noto Serif SC", "Songti SC", "Microsoft YaHei", serif';
    ctx.fillText('思维测试 · 成员双六边形对比图', 76, 134);

    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    ctx.fillStyle = colors.muted;
    ctx.font = '400 16px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(dateStr, W - 76, 86);
    ctx.textAlign = 'left';

    // Legend row
    let lx = 76;
    const ly = 178;
    ctx.font = '500 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    members.forEach((m) => {
      const textW = ctx.measureText(m.name).width;
      const pillW = textW + 44;
      if (lx + pillW > W - 76) return;

      ctx.fillStyle = colors.card;
      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 1.5;
      roundRect(ctx, lx, ly - 22, pillW, 34, 17);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(lx + 18, ly - 5, 6, 0, Math.PI * 2);
      ctx.fillStyle = m.color;
      ctx.fill();

      ctx.fillStyle = colors.ink;
      ctx.fillText(m.name, lx + 32, ly + 1);
      lx += pillW + 14;
    });

    // Draw two chart panels
    drawRadarPanelCanvas(ctx, {
      x: 76,
      y: 224,
      w: 706,
      h: 650,
      chartId: 'perception',
      members,
      colors
    });

    drawRadarPanelCanvas(ctx, {
      x: 818,
      y: 224,
      w: 706,
      h: 650,
      chartId: 'stance',
      members,
      colors
    });

    // Footer
    ctx.fillStyle = colors.faint;
    ctx.font = '400 14px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('系统观察手记 · 纯本地生成，数据仅保存于本地浏览器', 76, H - 56);

    // Download
    const link = document.createElement('a');
    link.download = `思维测试对比图_${dateStr.replace(/-/g, '')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('已导出高清 PNG 对比图');
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawRadarPanelCanvas(ctx, opts) {
    const { x, y, w, h, chartId, members, colors } = opts;
    const chartMeta = DATA.charts[chartId];
    const axes = chartMeta.axes;
    const n = axes.length;

    // Panel background & border
    ctx.fillStyle = colors.card;
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    // Panel title
    ctx.fillStyle = colors.ink;
    ctx.font = '600 24px "Noto Serif SC", "Songti SC", "Microsoft YaHei", serif';
    ctx.fillText(chartMeta.title, x + 28, y + 46);

    ctx.fillStyle = colors.muted;
    ctx.font = '400 15px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(chartMeta.subtitle, x + w - 28, y + 44);
    ctx.textAlign = 'left';

    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 28, y + 66);
    ctx.lineTo(x + w - 28, y + 66);
    ctx.stroke();

    const cx = x + w / 2;
    const cy = y + 368;
    const radius = 215;

    let maxVal = 3;
    const list = members.map((m) => {
      const sc = computeMemberScores(m)[chartId];
      axes.forEach((a) => {
        if (sc[a.key] > maxVal) maxVal = sc[a.key];
      });
      return { member: m, scores: sc };
    });

    const ringCount = maxVal <= 4 ? maxVal : 4;

    // Rings
    for (let r = 1; r <= ringCount; r++) {
      const rr = (radius * r) / ringCount;
      const pts = getAxisPoints(cx, cy, rr, n);
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.strokeStyle = r === ringCount ? colors.border : colors.grid;
      ctx.lineWidth = r === ringCount ? 1.5 : 1;
      ctx.stroke();

      const tickVal = Math.round((maxVal * r) / ringCount * 10) / 10;
      ctx.fillStyle = colors.faint;
      ctx.font = '400 13px ui-monospace, Consolas, monospace';
      ctx.fillText(Number.isInteger(tickVal) ? String(tickVal) : tickVal.toFixed(1), cx + 8, cy - rr + 14);
    }

    // Spokes & labels
    const outerPts = getAxisPoints(cx, cy, radius, n);
    const labelPts = getAxisPoints(cx, cy, radius + 34, n);
    outerPts.forEach((p, i) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = colors.grid;
      ctx.lineWidth = 1;
      ctx.stroke();

      const lp = labelPts[i];
      ctx.fillStyle = colors.muted;
      ctx.font = '500 18px "PingFang SC", "Microsoft YaHei", sans-serif';
      if (Math.cos(lp.angle) > 0.25) ctx.textAlign = 'left';
      else if (Math.cos(lp.angle) < -0.25) ctx.textAlign = 'right';
      else ctx.textAlign = 'center';

      let dy = 6;
      if (Math.sin(lp.angle) < -0.8) dy = 0;
      if (Math.sin(lp.angle) > 0.8) dy = 14;
      ctx.fillText(axes[i].label, lp.x, lp.y + dy);
    });
    ctx.textAlign = 'left';

    // Polygons
    list.forEach(({ member, scores }) => {
      const pts = axes.map((a, i) => {
        const val = scores[a.key] || 0;
        const ratio = maxVal > 0 ? val / maxVal : 0;
        const effR = radius * Math.max(ratio, 0.04);
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        return { x: cx + effR * Math.cos(angle), y: cy + effR * Math.sin(angle), val };
      });

      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();

      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = member.color;
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = member.color;
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.stroke();

      pts.forEach((p) => {
        if (p.val > 0) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4.8, 0, Math.PI * 2);
          ctx.fillStyle = member.color;
          ctx.fill();
        }
      });
    });
  }

  // ===== Backup / Restore JSON =====
  function exportBackupJson() {
    const payload = JSON.stringify(state, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const d = new Date();
    const ds = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    a.href = url;
    a.download = `系统观察手记存档_${ds}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出本地存档 JSON');
  }

  function importBackupJson(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.members)) {
          throw new Error('格式无效');
        }
        if (state.members.length > 0 && !confirm('导入存档将覆盖当前浏览器中的记录，确定继续吗？')) {
          return;
        }
        state = { version: 1, members: parsed.members };
        selectedCompareIds.clear();
        saveState();
        showView('view-hub');
        showToast(`已导入 ${state.members.length} 位成员记录`);
      } catch (e) {
        showToast('存档文件格式不正确，无法导入');
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ===== Event Bindings =====
  function bindEvents() {
    $('btnBrandHome').addEventListener('click', () => showView('view-chapters'));
    $('btnEnterCh1').addEventListener('click', () => showView('view-hub'));
    $('btnQuickCompare').addEventListener('click', () => showView('view-compare'));
    $('btnHubBack').addEventListener('click', () => showView('view-chapters'));
    $('btnGoCompare').addEventListener('click', () => showView('view-compare'));

    // Start member quiz form
    $('formStartMember').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('inputMemberName');
      const name = input.value.trim();
      if (!name) {
        input.focus();
        return;
      }

      const existing = state.members.find((m) => m.name === name);
      if (existing) {
        const total = DATA.questions.length;
        const done = Object.keys(existing.answers || {}).length >= total;
        if (done) {
          if (!confirm(`成员「${name}」已完成测试，是否清空记录并重新作答？`)) return;
          existing.answers = {};
          existing.lastIndex = 0;
          existing.color = selectedColorHex;
          existing.updatedAt = Date.now();
          saveState();
        }
        input.value = '';
        startQuizForMember(existing.id);
        return;
      }

      const newMember = {
        id: 'm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        name,
        color: selectedColorHex,
        answers: {},
        lastIndex: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      state.members.push(newMember);
      saveState();
      input.value = '';
      startQuizForMember(newMember.id);
    });

    // Quiz controls
    $('btnSaveAndExit').addEventListener('click', () => {
      const m = getMemberById(activeMemberId);
      if (m) {
        m.lastIndex = currentQIndex;
        saveState();
        showToast(`已暂存「${m.name}」的进度`);
      }
      showView('view-hub');
    });

    $('btnPrevQ').addEventListener('click', () => {
      clearTimeout(autoAdvanceTimer);
      if (currentQIndex > 0) {
        currentQIndex--;
        renderQuizQuestion();
      }
    });

    $('btnNextQ').addEventListener('click', () => {
      clearTimeout(autoAdvanceTimer);
      const total = DATA.questions.length;
      const m = getMemberById(activeMemberId);
      if (!m) return;

      if (currentQIndex < total - 1) {
        currentQIndex++;
        renderQuizQuestion();
      } else if (Object.keys(m.answers).length >= total) {
        m.updatedAt = Date.now();
        saveState();
        selectedCompareIds.add(m.id);
        showView('view-complete');
      }
    });

    // Complete view controls
    $('btnCompleteHome').addEventListener('click', () => showView('view-hub'));
    $('btnCompleteCompare').addEventListener('click', () => showView('view-compare'));

    // Compare view controls
    $('btnCompareToHub').addEventListener('click', () => showView('view-hub'));
    $('btnCompareToChapters').addEventListener('click', () => showView('view-chapters'));
    $('btnExportPng').addEventListener('click', exportComparisonPng);

    $('btnSelectAllMembers').addEventListener('click', () => {
      getCompletedMembers().forEach((m) => selectedCompareIds.add(m.id));
      renderCompare();
    });

    $('btnClearMembers').addEventListener('click', () => {
      selectedCompareIds.clear();
      renderCompare();
    });

    // Matrix filter tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        matrixFilter = btn.dataset.filter || 'all';
        const activeMembers = getCompletedMembers().filter((m) => selectedCompareIds.has(m.id));
        renderAnswerMatrix(activeMembers);
      });
    });

    // Theme & JSON backup
    $('btnToggleTheme').addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      applyTheme(isDark ? 'light' : 'dark');
      // Re-render SVG radar colors if currently visible
      if (!$('view-compare').classList.contains('hidden')) renderCompare();
      if (!$('view-complete').classList.contains('hidden')) renderComplete();
    });

    $('btnExportJson').addEventListener('click', exportBackupJson);
    $('inputImportJson').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) importBackupJson(file);
      e.target.value = '';
    });
  }

  // ===== Init =====
  initTheme();
  bindEvents();
  showView('view-chapters');
})();
