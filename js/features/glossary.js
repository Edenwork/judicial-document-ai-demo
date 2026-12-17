(function (global) {
  "use strict";
  const App = global.JudicialApp;

  // 示範資料；一筆長名稱可包含多個短名稱。
  const terms = [
    { longName: "Mutual Legal Assistance", shortNames: ["MLA"] },
    { longName: "Mutual Legal Assistance Treaty", shortNames: ["MLAT"] },
    { longName: "司法互助", shortNames: ["司法協助", "司法協作"] },
    { longName: "中華民國法務部", shortNames: ["法務部", "MOJ"] },
    { longName: "美國司法部", shortNames: ["美國 DOJ", "US DOJ"] },
    { longName: "電子郵件", shortNames: ["Email", "E-mail"] },
    { longName: "網際網路協定位址", shortNames: ["IP 位址", "IP address"] },
    { longName: "應用程式介面", shortNames: ["API"] }
  ];

  const STORAGE_KEY = "judicial-demo.glossary.v1";
  const PAGE_SIZE = 10;

  App.initGlossary = function () {
    const page = document.getElementById("page-glossary");
    const input = document.getElementById("glossarySearch");
    const body = document.getElementById("glossaryRows");
    const count = document.getElementById("glossaryCount");
    const empty = document.getElementById("glossaryEmpty");
    if (!page || !input || !body || !count || !empty || page.dataset.crudReady) return;
    page.dataset.crudReady = "true";
    let rows = terms.flatMap(term => term.shortNames.map(shortName => ({ longName: term.longName, shortName, remarks: "" })));
    const remarkDrafts = new Map();
    let currentPage = 1;
    let editingIndex = null;
    let deletingIndex = null;
    const normalize = value => value.trim().toLocaleLowerCase();
    const status = document.createElement("p");
    status.className = "subtle small mt-3";
    status.setAttribute("role", "status");
    page.append(status);
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (!Array.isArray(parsed) || !parsed.every(row => row && typeof row.longName === "string" && row.longName.trim() && typeof row.shortName === "string" && row.shortName.trim())) throw new Error("invalid data");
        rows = parsed.map(row => ({ ...row, remarks: typeof row.remarks === "string" ? row.remarks : "" }));
      }
    } catch (_) {
      status.textContent = "無法讀取已儲存的詞彙，暫時顯示預設資料。";
    }
    const note = page.querySelector(":scope > p.subtle");
    if (note && note !== status) note.textContent = " ";
    const toolbar = document.createElement("div");
    toolbar.className = "glossary-toolbar";
    input.closest(".glossary-search").before(toolbar);
    toolbar.append(input.closest(".glossary-search"));
    const add = document.createElement("button");
    add.type = "button";
    add.className = "btn btn-primary";
    add.textContent = "新增詞彙";
    toolbar.append(add);
    const heading = document.createElement("th");
    heading.scope = "col";
    heading.textContent = "操作";
    const remarksHeading = document.createElement("th");
    remarksHeading.scope = "col";
    remarksHeading.textContent = "備註";
    body.closest("table").querySelector("thead tr").append(remarksHeading, heading);
    const pagination = document.createElement("nav");
    pagination.id = "glossaryPagination";
    pagination.className = "admin-pagination";
    pagination.setAttribute("aria-label", "詞彙分頁");
    pagination.innerHTML = `<span class="admin-pagination-summary" aria-live="polite"></span>
      <div class="admin-pagination-controls">
        <button class="btn btn-sm btn-outline-secondary" type="button" data-direction="prev"><i data-lucide="chevron-left"></i>上一頁</button>
        <div class="admin-page-numbers" aria-label="頁碼"></div>
        <button class="btn btn-sm btn-outline-secondary" type="button" data-direction="next">下一頁<i data-lucide="chevron-right"></i></button>
      </div>`;
    page.querySelector(".glossary-panel").append(pagination);
    const dialog = document.createElement("dialog");
    dialog.className = "glossary-dialog";
    dialog.setAttribute("aria-labelledby", "glossaryDialogTitle");
    dialog.innerHTML = `<form id="glossaryForm">
      <h3 id="glossaryDialogTitle">新增詞彙</h3>
      <div id="glossaryEditChoice" class="mb-3" hidden>
        <label for="glossaryEditAlias">選擇要編輯的短名稱</label>
        <div class="glossary-edit-choice-controls">
          <select class="form-select" id="glossaryEditAlias"></select>
          <div class="glossary-edit-choice-buttons">
            <button type="button" class="btn btn-outline-secondary" id="glossaryAddAlias">＋ 新增短名稱</button>
            <button type="button" class="btn btn-outline-danger" id="glossaryRemoveAlias">刪除短名稱</button>
          </div>
        </div>
      </div>
      <label for="glossaryLongName">術語（長名稱） <span aria-hidden="true">*</span></label>
      <input class="form-control" id="glossaryLongName" required maxlength="200" autocomplete="off">
      <label for="glossaryShortName">術語（短名稱） <span aria-hidden="true">*</span></label>
      <input class="form-control" id="glossaryShortName" required maxlength="200" autocomplete="off">
      <p class="subtle small" id="glossaryShortNameHint">每筆填寫一個短名稱；相同長名稱可新增不同的短名稱。</p>
      <div id="glossaryRemarksGroup">
        <label for="glossaryRemarks">備註（選填）</label>
        <textarea class="form-control" id="glossaryRemarks" rows="2" aria-describedby="glossaryRemarksHint"></textarea>
        <p class="subtle small mt-2" id="glossaryRemarksHint">相同長名稱的所有短名稱共用這份備註。</p>
      </div>
      <p class="glossary-error" role="alert" id="glossaryError"></p>
      <div class="glossary-dialog-actions"><button type="button" class="btn btn-outline-secondary" data-cancel>取消</button><button type="submit" class="btn btn-primary">儲存</button></div>
    </form>`;
    const deletion = document.createElement("dialog");
    deletion.className = "glossary-dialog";
    deletion.setAttribute("aria-labelledby", "glossaryDeleteTitle");
    deletion.innerHTML = `<h3 id="glossaryDeleteTitle">刪除詞彙</h3>
      <div id="glossaryDeleteChoice" class="mb-3" hidden>
        <label for="glossaryDeleteAlias">選擇要刪除的短名稱</label>
        <select class="form-select" id="glossaryDeleteAlias"></select>
      </div>
      <p>確定要刪除以下對照嗎？此操作無法復原。</p><p class="glossary-delete-target"></p><p id="glossaryLastAliasHint" class="subtle small" hidden>這是最後一個短名稱。刪除後，這筆詞彙及其備註也會一併移除。</p><p class="glossary-error" role="alert"></p><div class="glossary-dialog-actions"><button type="button" class="btn btn-outline-secondary" data-cancel autofocus>取消</button><button type="button" class="btn btn-danger" data-confirm>確認刪除</button></div>`;
    page.append(dialog, deletion);
    const form = dialog.querySelector("form");
    const longInput = dialog.querySelector("#glossaryLongName");
    const shortInput = dialog.querySelector("#glossaryShortName");
    const editChoice = dialog.querySelector("#glossaryEditChoice");
    const editAlias = dialog.querySelector("#glossaryEditAlias");
    const addAliasButton = dialog.querySelector("#glossaryAddAlias");
    const removeAliasButton = dialog.querySelector("#glossaryRemoveAlias");
    const deleteChoice = deletion.querySelector("#glossaryDeleteChoice");
    const deleteAlias = deletion.querySelector("#glossaryDeleteAlias");
    const deleteTarget = deletion.querySelector(".glossary-delete-target");
    const deleteError = deletion.querySelector(".glossary-error");
    const error = dialog.querySelector("#glossaryError");
    function persist(next, errorElement) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); }
      catch (_) { errorElement.textContent = "儲存失敗，請確認瀏覽器允許儲存資料或有足夠空間後再試。"; return false; }
      rows = next;
      return true;
    }
    const modalRemarks = dialog.querySelector("#glossaryRemarks");
    const modalDrafts = new Map();
    const aliasDrafts = new Map();
    let newNameRemarks;
    function syncRemarks() {
      const key = normalize(longInput.value);
      const existing = rows.find(row => normalize(row.longName) === key);
      const original = rows[editingIndex];
      modalRemarks.value = modalDrafts.get(key) ?? remarkDrafts.get(key) ?? existing?.remarks
        ?? newNameRemarks ?? modalDrafts.get(normalize(original?.longName ?? "")) ?? original?.remarks ?? "";
    }
    longInput.addEventListener("input", syncRemarks);
    modalRemarks.addEventListener("input", () => {
      const key = normalize(longInput.value);
      if (rows.some(row => normalize(row.longName) === key)) modalDrafts.set(key, modalRemarks.value);
      else newNameRemarks = modalRemarks.value;
    });
    function withRemarks(list, key, remarks) {
      return list.map(row => normalize(row.longName) === key ? { ...row, remarks } : row);
    }
    function clearRemovedDraft(key) {
      if (!rows.some(row => normalize(row.longName) === key)) remarkDrafts.delete(key);
    }
    function setAddAliasMode(enabled) {
      longInput.readOnly = enabled;
      editAlias.disabled = enabled;
      removeAliasButton.disabled = enabled;
      addAliasButton.textContent = enabled ? "返回編輯" : "＋ 新增短名稱";
      longInput.labels[0].querySelector("span").hidden = enabled;
      dialog.querySelector("#glossaryShortNameHint").hidden = enabled;
      dialog.querySelector("#glossaryRemarksGroup").hidden = enabled;
    }
    function loadSelectedAlias(adding = false) {
      editingIndex = adding ? null : Number(editAlias.value);
      setAddAliasMode(adding);
      const draft = aliasDrafts.get(editingIndex);
      if (adding) {
        longInput.value = rows[Number(editAlias.value)].longName;
        shortInput.value = draft?.shortName ?? "";
      } else {
        const term = draft ?? rows[editingIndex];
        longInput.value = term.longName;
        shortInput.value = term.shortName;
        syncRemarks();
      }
      error.textContent = "";
    }
    function saveAliasDraft() {
      aliasDrafts.set(editingIndex, { longName: longInput.value, shortName: shortInput.value });
    }
    editAlias.addEventListener("change", () => {
      saveAliasDraft();
      loadSelectedAlias();
    });
    addAliasButton.addEventListener("click", () => {
      const adding = !editAlias.disabled;
      saveAliasDraft();
      loadSelectedAlias(adding);
      if (adding) shortInput.focus();
    });

    function openEditor(aliases = null) {
      form.reset();
      modalDrafts.clear();
      aliasDrafts.clear();
      newNameRemarks = undefined;
      error.textContent = "";
      editingIndex = null;
      setAddAliasMode(false);
      editChoice.hidden = aliases === null;
      dialog.querySelector("h3").textContent = aliases ? "編輯詞彙" : "新增詞彙";
      editAlias.replaceChildren();
      if (aliases !== null) {
        editAlias.append(...aliases.map(({ shortName, index }) => new Option(shortName, index)));
        loadSelectedAlias();
      }
      dialog.showModal();
      (aliases?.length > 1 ? editAlias : longInput).focus();
    }
    function updateDeleteTarget() {
      deletingIndex = Number(deleteAlias.value);
      const term = rows[deletingIndex];
      deleteTarget.textContent = term.longName + "／" + term.shortName;
      const key = normalize(term.longName);
      deletion.querySelector("#glossaryLastAliasHint").hidden = rows.some((row, index) =>
        index !== deletingIndex && normalize(row.longName) === key);
      deleteError.textContent = "";
    }
    deleteAlias.addEventListener("change", updateDeleteTarget);

    function openDeletion(aliases) {
      deletion.querySelector("h3").textContent = dialog.open ? "刪除短名稱" : "刪除詞彙";
      deleteChoice.hidden = aliases.length === 1;
      deleteAlias.replaceChildren(...aliases.map(({ shortName, index }) => new Option(shortName, index)));
      updateDeleteTarget();
      deletion.showModal();
    }

    removeAliasButton.addEventListener("click", () => {
      if (editingIndex === null) return;
      openDeletion([{ shortName: rows[editingIndex].shortName, index: editingIndex }]);
    });

    function refreshEditorAfterDeletion(indexRemoved) {
      const selectedPosition = editAlias.selectedIndex;
      editAlias.options[selectedPosition].remove();
      for (const option of editAlias.options) {
        const index = Number(option.value);
        if (index > indexRemoved) option.value = index - 1;
      }
      const drafts = [...aliasDrafts];
      aliasDrafts.clear();
      for (const [index, draft] of drafts) {
        if (index === indexRemoved) continue;
        const updatedIndex = index !== null && index > indexRemoved ? index - 1 : index;
        aliasDrafts.set(updatedIndex, draft);
      }
      editAlias.selectedIndex = Math.min(selectedPosition, editAlias.options.length - 1);
      loadSelectedAlias();
      editAlias.focus();
    }

    function render(focusEditKey) {
      const query = normalize(input.value);
      const groups = new Map();
      rows.forEach((term, index) => {
        const key = normalize(term.longName);
        if (!groups.has(key)) groups.set(key, { longName: term.longName, aliases: [] });
        groups.get(key).aliases.push({ shortName: term.shortName, index });
      });
      const matches = [...groups.values()].filter(({ longName, aliases }) =>
        normalize(longName).includes(query) ||
        aliases.some(({ shortName }) => normalize(shortName).includes(query)));
      const totalPages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
      currentPage = Math.min(currentPage, totalPages);
      const start = (currentPage - 1) * PAGE_SIZE;
      body.replaceChildren();
      matches.slice(start, start + PAGE_SIZE).forEach(({ longName, aliases }) => {
        const row = document.createElement("tr");
        const nameCell = document.createElement("td");
        nameCell.textContent = longName;
        const shortCell = document.createElement("td");
        const badges = document.createElement("div");
        badges.className = "glossary-aliases";
        aliases.forEach(({ shortName }) => {
          const badge = document.createElement("span");
          badge.className = "glossary-alias";
          badge.textContent = shortName;
          badges.append(badge);
        });
        shortCell.append(badges);
        const remarksCell = document.createElement("td");
        const key = normalize(longName);
        let saved = rows[aliases[0].index].remarks;
        const preview = document.createElement("button");
        preview.type = "button";
        preview.className = "glossary-remark-preview";
        preview.addEventListener("click", () => editRemarks(true));
        function showRemarks(focus) {
          remarkDrafts.delete(key);
          preview.textContent = saved.trim() ? saved : "新增備註";
          preview.classList.toggle("is-empty", !saved.trim());
          preview.setAttribute("aria-label", (saved.trim() ? "編輯備註：" + saved : "新增備註") + "（" + longName + "）");
          remarksCell.replaceChildren(preview);
          if (focus) preview.focus();
        }
        function editRemarks(focus) {
          const editor = document.createElement("div");
          editor.className = "glossary-remark-editor";
          const field = document.createElement("textarea");
          field.className = "form-control";
          field.rows = 2;
          field.setAttribute("aria-label", "備註：" + longName);
          field.value = remarkDrafts.get(key) ?? saved;
          const controls = document.createElement("div");
          controls.className = "glossary-remark-controls";
          function action(label, icon, handler) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "icon-btn";
            button.title = label;
            button.setAttribute("aria-label", label + "：" + longName);
            button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icon}"/></svg>`;
            button.addEventListener("click", handler);
            controls.append(button);
          }
          action("取消編輯備註", "M6 6l12 12M18 6 6 18", () => showRemarks(true));
          action("儲存備註", "m5 12 4 4L19 6", () => {
            if (!persist(withRemarks(rows, key, field.value), status)) return;
            saved = field.value;
            showRemarks(true);
            status.textContent = "已儲存「" + longName + "」的備註。";
          });
          function updateControls() {
            controls.hidden = field.value === saved;
            if (controls.hidden) remarkDrafts.delete(key);
            else remarkDrafts.set(key, field.value);
          }
          field.addEventListener("input", updateControls);
          field.addEventListener("blur", () => {
            if (controls.hidden) showRemarks(false);
          });
          field.addEventListener("keydown", event => {
            if (event.key === "Escape" && !event.isComposing) showRemarks(true);
          });
          updateControls();
          editor.append(field, controls);
          remarksCell.replaceChildren(editor);
          if (focus) field.focus();
        }
        if (remarkDrafts.has(key)) editRemarks(false);
        else showRemarks(false);
        const actions = document.createElement("td");
        const group = document.createElement("div");
        group.className = "glossary-row-actions";
        ["編輯", "刪除"].forEach((label, action) => {
          const button = document.createElement("button");
          button.type = "button";
          if (action === 0) {
            button.className = "icon-btn";
            button.innerHTML = '<i data-lucide="pencil" aria-hidden="true"></i>';
          } else {
            button.className = "btn btn-sm btn-outline-danger";
            button.textContent = label;
          }
          button.setAttribute("aria-label", label + "：" + longName);
          button.addEventListener("click", () => {
            if (action) openDeletion(aliases);
            else openEditor(aliases);
          });
          group.append(button);
        });
        actions.append(group);
        row.append(nameCell, shortCell, remarksCell, actions);
        body.append(row);
        if (focusEditKey === key) group.querySelector("button").focus();
      });
      count.textContent = query ? "顯示 " + matches.length + " / " + groups.size + " 筆" : "共 " + groups.size + " 筆";
      empty.hidden = matches.length !== 0;
      empty.textContent = rows.length ? "找不到符合的詞彙，請嘗試其他關鍵字。" : "尚無詞彙，請點選「新增詞彙」。";
      pagination.querySelector(".admin-pagination-summary").textContent = matches.length ? `第 ${start + 1}–${Math.min(start + PAGE_SIZE, matches.length)} 筆，共 ${matches.length} 筆` : "共 0 筆";
      pagination.querySelector('[data-direction="prev"]').disabled = currentPage === 1;
      pagination.querySelector('[data-direction="next"]').disabled = currentPage === totalPages;
      const numbers = pagination.querySelector(".admin-page-numbers");
      numbers.replaceChildren();
      for (let n = 1; n <= totalPages; n++) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "btn btn-sm audit-page-button" + (n === currentPage ? " active" : "");
        button.textContent = n;
        button.setAttribute("aria-label", "第 " + n + " 頁");
        if (n === currentPage) button.setAttribute("aria-current", "page");
        button.addEventListener("click", () => { currentPage = n; render(); });
        numbers.append(button);
      }
      App.renderIcons?.();
    }
    add.addEventListener("click", () => openEditor());
    [dialog, deletion].forEach(modal => modal.querySelector("[data-cancel]").addEventListener("click", () => modal.close()));
    form.addEventListener("submit", event => {
      event.preventDefault();
      const term = { ...(editingIndex === null ? {} : rows[editingIndex]), longName: longInput.value.trim(), shortName: shortInput.value.trim() };
      const key = normalize(term.longName);
      const previousKey = editingIndex === null ? null : normalize(rows[editingIndex].longName);
      term.remarks = modalRemarks.value;
      if (!term.longName || !term.shortName) { error.textContent = "請填寫長名稱及短名稱，不能只有空白。"; return; }
      if (rows.some((row, index) => index !== editingIndex && normalize(row.longName) === normalize(term.longName) && normalize(row.shortName) === normalize(term.shortName))) {
        error.textContent = "此長名稱與短名稱的對照已存在。"; return;
      }
      if (longInput.readOnly) {
        term.remarks = rows.find(row => normalize(row.longName) === key).remarks;
        if (!persist([...rows, term], error)) return;
        dialog.close();
        render(key);
        status.textContent = "已新增短名稱。";
        return;
      }
      const next = rows.slice();
      if (editingIndex === null) next.unshift(term); else next[editingIndex] = term;
      if (!persist(withRemarks(next, key, term.remarks), error)) return;
      remarkDrafts.delete(key);
      if (previousKey) clearRemovedDraft(previousKey);
      if (editingIndex === null) { input.value = ""; currentPage = 1; }
      dialog.close();
      render();
      status.textContent = editingIndex === null ? "已新增詞彙。" : "已儲存詞彙修改。";
    });
    deletion.querySelector("[data-confirm]").addEventListener("click", () => {
      const key = normalize(rows[deletingIndex].longName);
      const fromEditor = dialog.open;
      if (!persist(rows.filter((_, index) => index !== deletingIndex), deleteError)) return;
      clearRemovedDraft(key);
      deletion.close();
      if (fromEditor) {
        if (editAlias.options.length > 1) {
          refreshEditorAfterDeletion(deletingIndex);
        } else {
          dialog.close();
          input.focus();
        }
      }
      render();
      status.textContent = fromEditor ? "已刪除短名稱。" : "已刪除詞彙。";
    });
    pagination.querySelector('[data-direction="prev"]').addEventListener("click", () => { currentPage--; render(); });
    pagination.querySelector('[data-direction="next"]').addEventListener("click", () => { currentPage++; render(); });
    input.addEventListener("input", () => { currentPage = 1; render(); });
    render();
  };
})(window);
