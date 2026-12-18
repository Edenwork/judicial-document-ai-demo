(function (global) {
  "use strict";

  const App = global.JudicialApp;
  const AUDIT_PAGE_SIZE = 10;
  const auditLogs = [
    {
      date: "2026-08-20",
      time: "15:18:42",
      user: "王小明",
      unit: "國際科／亞洲股",
      module: "AI 覆核",
      action: "修正 AI 擷取欄位",
      target: "美國平台帳號資料保全請求書",
      result: "成功",
    },
    {
      date: "2026-08-20",
      time: "14:52:10",
      user: "陳怡君",
      unit: "國際科／歐洲股",
      module: "案件管理",
      action: "查詢文件",
      target: "ML-2026-0817-08 英國證人訊問協助請求書",
      result: "成功",
    },
    {
      date: "2026-08-20",
      time: "13:41:27",
      user: "林志宏",
      unit: "系統管理",
      module: "帳號管理",
      action: "解除帳號鎖定",
      target: "帳號：hsu.mt",
      result: "成功",
    },
    {
      date: "2026-08-20",
      time: "11:26:03",
      user: "徐美婷",
      unit: "國際科／美洲股",
      module: "登入驗證",
      action: "帳號登入",
      target: "司法互助AI助理",
      result: "失敗",
    },
    {
      date: "2026-08-20",
      time: "10:08:55",
      user: "黃建國",
      unit: "國兩司",
      module: "AI 覆核",
      action: "需人工審核核准",
      target: "日本銀行交易紀錄調取請求書",
      result: "成功",
    },
    {
      date: "2026-08-20",
      time: "09:17:36",
      user: "何宗翰",
      unit: "兩岸科",
      module: "登入驗證",
      action: "變更密碼",
      target: "帳號：ho.zh",
      result: "成功",
    },
  ];

  const additionalAuditLogs = [
    ["2026-08-20", "08:52:14", "陳國勝", "國際科", "帳號管理", "修改角色權限", "角色：國際科主管", "成功"],
    ["2026-08-20", "08:31:09", "林淑恩", "亞洲股／東南亞", "案件管理", "下載文件", "新加坡公司登記資料附件", "成功"],
    ["2026-08-20", "08:12:46", "張雅雯", "國際科／歐洲股", "登入驗證", "帳號登入", "司法互助AI助理", "成功"],
    ["2026-08-20", "07:58:22", "系統服務", "系統管理", "案件管理", "批次匯入文件", "ML-2026-0820-03，共 4 份文件", "成功"],
    ["2026-08-19", "17:42:18", "王小明", "國際科／亞洲股", "AI 覆核", "確認 AI 摘要", "加拿大電子郵件證據保全請求書", "成功"],
    ["2026-08-19", "16:35:51", "徐美婷", "國際科／美洲股", "案件管理", "修改案件國家", "ML-2026-0818-04", "成功"],
    ["2026-08-19", "15:27:33", "林志宏", "系統管理", "帳號管理", "停用使用者帳號", "帳號：lin.cy", "成功"],
    ["2026-08-19", "14:19:07", "何宗翰", "兩岸科", "登入驗證", "帳號登入", "司法互助AI助理", "失敗"],
    ["2026-08-19", "13:08:44", "黃建國", "國兩司", "AI 覆核", "退回人工審核", "德國電信通聯紀錄調取請求書", "成功"],
    ["2026-08-19", "11:56:20", "陳怡君", "國際科／歐洲股", "案件管理", "查詢文件", "法國公司實質受益人資料請求書", "成功"],
    ["2026-08-19", "10:43:05", "王小明", "國際科／亞洲股", "AI 覆核", "修正證據類型標籤", "日本虛擬資產交易資料補充請求書", "成功"],
    ["2026-08-19", "09:28:39", "系統服務", "系統管理", "案件管理", "OCR 處理失敗", "澳洲虛擬資產錢包交易紀錄", "失敗"],
    ["2026-08-18", "17:16:12", "張雅雯", "國際科／歐洲股", "案件管理", "新增案件文件", "英國證人訊問筆錄與認證文件", "成功"],
    ["2026-08-18", "16:04:58", "林志宏", "系統管理", "帳號管理", "新增使用者帳號", "帳號：chang.yw", "成功"],
    ["2026-08-18", "14:51:31", "林淑恩", "亞洲股／東南亞", "AI 覆核", "批次確認正常欄位", "新加坡公司登記與實質受益人請求書", "成功"],
    ["2026-08-18", "13:37:26", "徐美婷", "國際科／美洲股", "登入驗證", "變更密碼", "帳號：hsu.mt", "成功"],
    ["2026-08-18", "11:22:43", "陳國勝", "國際科", "帳號管理", "解除帳號鎖定", "帳號：wang.xm", "成功"],
    ["2026-08-18", "09:09:15", "系統服務", "系統管理", "案件管理", "發布 API 資料", "ML-2026-0815-06", "成功"],
  ].map(function (entry) {
    return {
      date: entry[0],
      time: entry[1],
      user: entry[2],
      unit: entry[3],
      module: entry[4],
      action: entry[5],
      target: entry[6],
      result: entry[7],
    };
  });

  auditLogs.push.apply(auditLogs, additionalAuditLogs);

  // Prototype event payloads; production values must be supplied by the audit API.
  const auditTypes = ['資料查詢', 'AI 生成', '文件下載', '人工覆核', '欄位修正', '關聯判定', '錯誤處理', '登入驗證', '帳號管理', '其他操作'];
  const samples = [
    ['資料查詢', '搜尋司法互助案件', { '功能': '智慧搜尋', '查詢內容與篩選條件': '司法文書送達；兩岸科；115 年 2 月', '可視範圍': '使用者所屬單位', '結果筆數': '12' }],
    ['AI 生成', '產生文件摘要', { '模型版本': '示範模型 v1.0', '提示語版本': 'summary-v2', '輸入來源': '司法互助請求書，第 1–3 頁', '輸出內容': '請求協助送達司法文書，並回覆送達結果。', '引用來源': '司法互助請求書，第 2 頁' }],
    ['文件下載', '匯出人工修正紀錄', { '對象文件': '司法互助請求書', '匯出內容': '欄位名稱、修正前值、修正後值及修正原因' }],
    ['人工覆核', '完成建檔清單', { '對象文件或案件': '司法互助請求書', '版本': 'v3', '原因': '承辦人已核對原始文件，確認內容無誤' }],
    ['欄位修正', '修改收文日期', { '欄位名稱': '收文日期', '修改前值': '2026-08-18', '修改後值': '2026-08-19' }],
    ['關聯判定', '判定關聯成立', { '關聯': 'ML-2026-0817-08 ↔ ML-2026-0819-02', '判定依據': '相同案件編號與當事人，後件為補充資料' }],
    ['錯誤處理', '轉為需人工處理', { '對象文件': '司法互助請求書附件', '失敗階段': 'OCR 文字辨識', '原因': '掃描頁面模糊，無法辨識必要欄位' }]
  ];
  samples.forEach((entry, i) => auditLogs.push({ date: '2026-08-20', time: '16:0' + i + ':00', user: '王小明', unit: '國際科／亞洲股', module: entry[0], type: entry[0], action: entry[1], target: 'ML-2026-0820-01 司法互助請求書', result: '成功', details: entry[2], demo: true }));
  const specificationSamples = [
    [
      "資料查詢",
      "問 AI",
      {
        "功能": "智慧搜尋／問 AI",
        "查詢內容與篩選條件": "司法文書送達；兩岸科；115 年 2 月",
        "可視範圍": "使用者授權科股",
        "結果筆數": 3
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "資料查詢",
      "產生彙整",
      {
        "功能": "彙整報告",
        "查詢內容與篩選條件": "司法文書送達；兩岸科；115 年 2 月",
        "可視範圍": "使用者授權科股",
        "結果筆數": 8
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "資料查詢",
      "關聯查詢",
      {
        "功能": "關聯圖",
        "查詢內容與篩選條件": "司法文書送達；兩岸科；115 年 2 月",
        "可視範圍": "使用者授權科股",
        "結果筆數": 4
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "資料查詢",
      "統計查詢",
      {
        "功能": "案件統計",
        "查詢內容與篩選條件": "司法文書送達；兩岸科；115 年 2 月",
        "可視範圍": "使用者授權科股",
        "結果筆數": 12
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "AI 生成",
      "欄位擷取",
      {
        "模型版本": "示範模型 v1.0",
        "提示語版本": "audit-demo-v2",
        "輸入來源": "司法互助請求書，第 1–3 頁",
        "輸出內容": "收文日期：2026-08-19；請求事項：司法文書送達",
        "引用來源": "司法互助請求書，第 2 頁"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "AI 生成",
      "產生回答",
      {
        "模型版本": "示範模型 v1.0",
        "提示語版本": "audit-demo-v2",
        "輸入來源": "司法互助請求書，第 1–3 頁",
        "輸出內容": "本件請求協助送達司法文書，並回覆送達結果。",
        "引用來源": "司法互助請求書，第 2 頁"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "AI 生成",
      "產生彙整",
      {
        "模型版本": "示範模型 v1.0",
        "提示語版本": "audit-demo-v2",
        "輸入來源": "司法互助請求書，第 1–3 頁",
        "輸出內容": "已彙整 8 件請求，其中 6 件為司法文書送達。",
        "引用來源": "司法互助請求書，第 2 頁"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "文件下載",
      "開啟原稿",
      {
        "對象文件": "司法互助請求書",
        "匯出內容": "原稿 PDF，第 1–3 頁（檢視）"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "文件下載",
      "下載原始檔",
      {
        "對象文件": "司法互助請求書",
        "匯出內容": "原始 PDF 檔案"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "文件下載",
      "匯出彙整",
      {
        "對象文件": "司法互助請求書",
        "匯出內容": "所選 8 件案件的彙整報告"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "文件下載",
      "匯出統計報表",
      {
        "對象文件": "司法互助請求書",
        "匯出內容": "115 年 2 月兩岸科統計表"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "人工覆核",
      "退回",
      {
        "對象文件或案件": "ML-2026-0820-01 司法互助請求書",
        "版本": "v3",
        "原因": "文件非本股業務，退回上傳者確認歸屬股"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "人工覆核",
      "刪除尚未建檔清單的文件",
      {
        "對象文件或案件": "ML-2026-0820-01 司法互助請求書",
        "版本": "v3",
        "原因": "重複上傳且尚未建檔清單，經確認刪除"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "人工覆核",
      "重新開啟修改",
      {
        "對象文件或案件": "ML-2026-0820-01 司法互助請求書",
        "版本": "v3",
        "原因": "建檔後發現收文日期誤植，重新開啟修正"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "人工覆核",
      "更正所屬股",
      {
        "對象文件或案件": "ML-2026-0820-01 司法互助請求書",
        "版本": "v3",
        "原因": "經授權將歸屬股由亞洲股更正為歐洲股"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "人工覆核",
      "合併案件",
      {
        "對象文件或案件": "ML-2026-0820-01 司法互助請求書",
        "版本": "v3",
        "原因": "確認為重複建案，保留 ML-2026-0820-01，合併 ML-2026-0820-02"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "欄位修正",
      "標記查無",
      {
        "欄位名稱": "來文文號",
        "修改前值": "AI 擷取：A-123",
        "修改後值": "查無"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "欄位修正",
      "還原原值",
      {
        "欄位名稱": "收文日期",
        "修改前值": "2026-08-18",
        "修改後值": "2026-08-19"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "欄位修正",
      "確認實體",
      {
        "欄位名稱": "當事人／王○明",
        "修改前值": "待確認",
        "修改後值": "已確認"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "欄位修正",
      "刪除實體",
      {
        "欄位名稱": "當事人／李○華",
        "修改前值": "候選實體（誤辨識）",
        "修改後值": "已刪除"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "關聯判定",
      "判定關聯不成立",
      {
        "關聯": "ML-2026-0820-01 ↔ ML-2026-0820-02",
        "判定依據": "同名但案號與請求事項不同，確認不屬同案"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "關聯判定",
      "人工建立關聯",
      {
        "關聯": "ML-2026-0820-01 ↔ ML-2026-0820-02",
        "判定依據": "補充文件引用原案號，承辦人確認屬同一案件"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "錯誤處理",
      "手動重送",
      {
        "對象文件": "司法互助請求書附件",
        "失敗階段": "回拋司互案管系統",
        "原因": "前次連線逾時，確認服務恢復後手動重送",
        "處理結果": "重送請求已受理；最終回拋結果待更新"
      },
      "ML-2026-0820-01 司法互助請求書"
    ],
    [
      "登入驗證",
      "帳號登出",
      {
        "登入帳號": "wang.xm",
        "登出方式": "使用者主動登出",
        "處理結果": "已結束本次工作階段"
      },
      "司法互助AI助理"
    ]
  ];
  specificationSamples.forEach((entry, i) => auditLogs.push({ date: '2026-08-20', time: '17:' + String(i).padStart(2, '0') + ':00', user: '王小明', unit: '國際科／亞洲股', module: entry[0], type: entry[0], action: entry[1], target: entry[3], result: '成功', details: entry[2], demo: true }));
  function prepareAudit(log) {
    if (!log.eventId) {
      log.eventId = 'EVT-DEMO-' + String(++prepareAudit.sequence).padStart(4, '0');
      log.traceId = 'TRACE-DEMO-' + String(prepareAudit.sequence).padStart(4, '0');
    }
    if (!log.type) log.type = log.module === '帳號管理' || log.module === '登入驗證' ? log.module : /失敗/.test(log.action) ? '錯誤處理' : /修正|修改|欄位/.test(log.action) ? '欄位修正' : /查詢|搜尋/.test(log.action) ? '資料查詢' : /下載|匯出/.test(log.action) ? '文件下載' : log.module === 'AI 覆核' ? '人工覆核' : '其他操作';
    return log;
  }
  prepareAudit.sequence = 0;
  auditLogs.forEach(prepareAudit);

  const initialAccounts = global.DemoCredentials.initialAccounts;
  const accountStatuses = ['啟用', '停用', '鎖定'];
  const accountIdPattern = /^[A-Za-z0-9._-]+$/;
  const periodDatePattern = /^\d{4}-\d{2}-\d{2}$/;
  const Delegation = App.accountDelegation;

  const Policy = App.organizationPolicy;
  const initialOrganization = Policy.tree;

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function getStatusClass(status) {
    return status === "成功" || status === "啟用"
      ? "status-ok"
      : status === "失敗" || status === "鎖定"
        ? "status-danger"
        : "status-neutral";
  }

  function flattenOrganization(node, result) {
    const nodes = result || [];
    nodes.push(node);
    node.children.forEach(function (child) { flattenOrganization(child, nodes); });
    return nodes;
  }

  function findOrganizationNode(node, nodeId) {
    if (node.id === nodeId) return node;
    for (const child of node.children) {
      const found = findOrganizationNode(child, nodeId);
      if (found) return found;
    }
    return null;
  }

  function findOrganizationPath(node, nodeId, path) {
    const nextPath = (path || []).concat(node);
    if (node.id === nodeId) return nextPath;
    for (const child of node.children) {
      const found = findOrganizationPath(child, nodeId, nextPath);
      if (found) return found;
    }
    return null;
  }

  App.initAdmin = function () {
    const accountPanel = document.getElementById('admin-account-list');
    accountPanel?.querySelector('.account-metrics')?.remove();
    accountPanel?.querySelectorAll(':scope > p.subtle').forEach(note => {
      if (note.textContent.trim() === '互動展示：帳號異動僅保留於本次頁面；未串接真實登入驗證。密碼欄請勿輸入真實密碼。') note.remove();
    });
    const accountPolicyButton = document.getElementById('accountPolicy');
    const addAccountButton = document.getElementById('addAccount');
    if (accountPolicyButton && addAccountButton) {
      const headingActions = document.createElement('div');
      headingActions.className = 'd-flex align-items-center flex-wrap gap-2';
      addAccountButton.before(headingActions);
      accountPolicyButton.classList.remove('mb-3');
      headingActions.append(accountPolicyButton, addAccountButton);
    }
    const auditTableBody = document.getElementById("auditTableBody");
    const auditPrevPage = document.getElementById("auditPrevPage");
    const auditNextPage = document.getElementById("auditNextPage");
    const auditPageNumbers = document.getElementById("auditPageNumbers");
    const auditPageSummary = document.getElementById("auditPageSummary");
    const accountTableBody = document.getElementById("accountTableBody");
    const organizationTree = document.getElementById("organizationTree");
    const key = "judicial-demo.organization.opa-v0.1";
    const accountKey = global.DemoCredentials.accountsKey;
    const byId = id => document.getElementById(id);
    let accounts = initialAccounts;
    let periods = [];
    let storedAccounts = null;
    let delegationExampleAdded = false;
    let validAccountState = true;
    let saved = initialOrganization;
    let originalValue = null;
    try {
      originalValue = localStorage.getItem(key);
      if (originalValue) {
        const tree = JSON.parse(originalValue);
        const nodes = flattenOrganization(tree);
        const ids = new Set(nodes.map(node => node.id));
        if (tree.id === initialOrganization.id && ids.size === nodes.length &&
          nodes.every(node => typeof node.name === "string" && /^[a-zA-Z0-9_-]+$/.test(node.id) &&
            ['department', 'section', 'division', 'leaf'].includes(node.type))) saved = Policy.upgradeTree(tree);
      }
    } catch { /* Use the built-in demo when stored data is unavailable. */ }
    try {
      storedAccounts = localStorage.getItem(accountKey);
      if (storedAccounts) {
        validAccountState = false;
        const state = JSON.parse(storedAccounts);
        if (Array.isArray(state.accounts) && Array.isArray(state.periods) && state.accounts.every(account =>
          account && typeof account.id === 'string' && accountIdPattern.test(account.id) &&
          ['name', 'unit', 'orgId', 'lastLogin'].every(field => typeof account[field] === 'string') &&
          typeof account.role === 'string' && accountStatuses.includes(account.status))) {
          validAccountState = true;
          delegationExampleAdded = state.delegationExampleAdded === true;
          accounts = global.DemoCredentials.withEmails(state.accounts).map(account => {
            const seed = initialAccounts.find(item => item.id === account.id);
            return {
              ...account,
              lastLogin: /^(今日|昨日|登入失敗)/.test(account.lastLogin) ? seed?.lastLogin || '—' : account.lastLogin,
            };
          });
          periods = state.periods.filter(period =>
            period && typeof period.id === 'string' && typeof period.sourceId === 'string' &&
            Array.isArray(period.proxyIds) && Array.isArray(period.scopeIds) &&
            periodDatePattern.test(period.start) && periodDatePattern.test(period.end) && period.start <= period.end);
        }
      }
    } catch { /* Use built-in accounts if no saved state can be read. */ }
    const getRoles = () => Policy.roles(flattenOrganization(saved));
    const importedRoles = getRoles();
    accounts = accounts.map(account => Policy.accountAssignment(account, importedRoles, id => findOrganizationPath(saved, id)));
    const leafIds = new Set(flattenOrganization(saved).filter(node => node.type === 'leaf').map(node => node.id));
    periods = periods.map(period => Policy.migratePeriod(period, leafIds, accounts.find(account => account.id === period.sourceId)));
    let organization = saved;
    let editing = false;
    let dirty = false;
    let nameMode = "";
    function accountUnit(account) {
      const path = findOrganizationPath(saved, account.orgId);
      return path ? scopeLabel(account.orgId) : account.unit;
    }
    const getAccount = id => accounts.find(account => account.id === id);
    function describeDelegation(proxyName, principal, principalId) {
      const unit = principal && (findOrganizationNode(saved, principal.orgId)?.name || principal.unit);
      return proxyName + '代理' + (unit ? unit + '的' : '') + (principal?.name || principalId);
    }
    function readLeafIds(tree, id) {
      const path = findOrganizationPath(tree, id);
      if (!path || path.some(node => node.enabled === false)) return [];
      function leaves(node) {
        if (node.enabled === false) return [];
        return node.type === 'leaf' ? [node.id] : node.children.flatMap(leaves);
      }
      return leaves(path.at(-1));
    }
    function readOwnScope(account) {
      if (account?.status !== '啟用') return [];
      if (account.systemRole === 'department_viewer') return readLeafIds(saved, saved.id);
      if (account.systemRole === 'section_viewer' && findOrganizationNode(saved, account.sectionId)?.type === 'section') {
        return readLeafIds(saved, account.sectionId);
      }
      if (account.systemRole === 'case_officer') {
        return [...new Set(account.officerScopes || [])].filter(id =>
          findOrganizationNode(saved, id)?.type === 'leaf' && readLeafIds(saved, id).length);
      }
      return [];
    }
    function accountRoleLabel(account) {
      return Policy.systemRoles.find(role => role.id === account.systemRole)?.name || '待確認';
    }
    function accountScopeLabel(account) {
      switch (account.systemRole) {
        case 'department_viewer': return '全司';
        case 'section_viewer': return account.sectionId ? scopeLabel(account.sectionId) : '待確認';
        case 'case_officer': return (account.officerScopes || []).map(id => findOrganizationNode(saved, id)?.name || '待確認').join('、') || '待確認';
        case 'system_admin': return '無案件查閱權限';
        default: return '待確認';
      }
    }
    function scopeLabel(id) {
      const path = findOrganizationPath(saved, id);
      return path?.slice(path.length > 1 ? 1 : 0).map(node => node.name).join('／') || id;
    }
    function saveAccountState(nextAccounts, nextPeriods, withExample = delegationExampleAdded) {
      try {
        if (localStorage.getItem(accountKey) !== storedAccounts || localStorage.getItem(key) !== originalValue) {
          return '另一個分頁已更新帳號或組織階層，請重新載入後再儲存。';
        }
        const value = JSON.stringify({ accounts: nextAccounts, periods: nextPeriods, delegationExampleAdded: withExample });
        localStorage.setItem(accountKey, value);
        storedAccounts = value;
        accounts = nextAccounts;
        periods = nextPeriods;
        delegationExampleAdded = withExample;
        return '';
      } catch {
        return '瀏覽器無法儲存帳號設定，請確認瀏覽器允許儲存網站資料。';
      }
    }
    if (validAccountState && !delegationExampleAdded) {
      const samples = [
        { id: 'demo-proxy-europe', name: '歐洲股承辦（示範）', email: 'opa.demo.europe@example.com', orgId: 'europe', officerScopes: ['europe_01'] },
        { id: 'demo-proxy-america', name: '美洲股承辦（示範）', email: 'opa.demo.america@example.com', orgId: 'america', officerScopes: ['america_01'] },
      ].map(sample => ({ ...sample, unit: scopeLabel(sample.orgId), role: '承辦人', systemRole: 'case_officer',
        jobTitle: '科員', sectionId: '', status: '啟用', lastLogin: '尚未登入' }));
      if (samples.every(sample => readOwnScope(sample).length && !accounts.some(account => account.id === sample.id || account.email === sample.email))) {
        const [principal, proxy] = samples;
        const start = Delegation.today();
        const endDate = new Date(start + 'T00:00:00Z');
        endDate.setUTCDate(endDate.getUTCDate() + 6);
        const samplePeriod = {
          id: 'demo-cross-division-proxy', sourceId: principal.id, proxyIds: [proxy.id],
          start, end: endDate.toISOString().slice(0, 10), scopeIds: readOwnScope(principal), pendingScopeIds: [],
        };
        saveAccountState([...accounts, ...samples], [...periods, samplePeriod], true);
      }
    }
    let selectedOrganizationId = "asia";
    let scopeAccountId = null;
    let matrixPreview = null;
    let currentAuditPage = 1;
    let auditSortKey = 'time';
    let auditSortDirection = 'descending';

    const auditPage = byId('page-audit');
    auditPage.querySelector('.admin-metrics')?.remove();
    const exportButton = byId('exportAuditLog');
    const toolbar = document.createElement('div');
    toolbar.className = 'audit-heading-actions';
    exportButton.before(toolbar);
    toolbar.innerHTML = `<form id="auditSearchForm" class="audit-search-form" role="search"><input id="auditKeyword" class="form-control" type="search" aria-label="搜尋稽核日誌" placeholder="搜尋使用者、對象或追蹤識別碼"><button class="btn btn-outline-secondary" type="submit" aria-label="搜尋"><i data-lucide="search"></i></button></form>`;
    toolbar.append(exportButton);
    const filters = document.createElement('form');
    filters.className = 'audit-filters';
    filters.innerHTML = `<label>開始日期<input class="form-control" id="auditStart" type="date"></label><label>結束日期<input class="form-control" id="auditEnd" type="date"></label><label>事件類型<select class="form-select" id="auditType"><option value="">全部事件</option>${auditTypes.map(t => '<option>' + t + '</option>').join('')}</select></label><label>結果<select class="form-select" id="auditOutcome"><option value="">全部結果</option><option>成功</option><option>失敗</option></select></label><span id="auditFilterError" role="alert"></span><button class="btn btn-primary" type="submit" id="auditApply" style="margin-left:auto">篩選</button>`;
    auditPage.querySelector('.audit-list-panel .panel-header').after(filters);
    const heads = auditPage.querySelectorAll('thead th');
    heads[1].textContent = '使用者／單位'; heads[2].textContent = '事件類型／操作'; heads[5].textContent = '詳情';
    const auditSortControls = [['time', '時間'], ['user', '使用者／單位']].map(([key, label], index) => {
      const heading = heads[index];
      heading.scope = 'col';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'audit-sort-button';
      const text = document.createElement('span');
      text.textContent = label;
      const indicator = document.createElement('span');
      indicator.setAttribute('aria-hidden', 'true');
      button.append(text, indicator);
      heading.replaceChildren(button);
      button.addEventListener('click', () => {
        auditSortDirection = auditSortKey === key && auditSortDirection === 'descending' ? 'ascending' : 'descending';
        auditSortKey = key;
        refreshAudit();
      });
      return { key, label, heading, button, indicator };
    });
    function syncAuditSortControls() {
      auditSortControls.forEach(({ key, label, heading, button, indicator }) => {
        const active = auditSortKey === key;
        const descending = auditSortDirection === 'descending';
        const nextDirection = active && descending ? '升冪' : '降冪';
        if (active) heading.setAttribute('aria-sort', auditSortDirection);
        else heading.removeAttribute('aria-sort');
        indicator.textContent = active ? (descending ? '↓' : '↑') : '↕';
        button.title = '切換為' + nextDirection;
        button.setAttribute('aria-label', label + (active ? '：目前' + (descending ? '降冪' : '升冪') : '') + '，點選切換為' + nextDirection);
      });
    }
    function compareAuditLogs(a, b) {
      const chronological = (a.date + 'T' + a.time).localeCompare(b.date + 'T' + b.time);
      const direction = auditSortDirection === 'ascending' ? 1 : -1;
      if (auditSortKey === 'time') return chronological * direction;
      const user = a.user.localeCompare(b.user, 'zh-Hant-TW', { numeric: true });
      const unit = a.unit.localeCompare(b.unit, 'zh-Hant-TW', { numeric: true });
      return (user || unit) * direction || -chronological;
    }
    const drawer = document.createElement('dialog');
    drawer.className = 'audit-drawer';
    drawer.setAttribute('aria-labelledby', 'auditDetailTitle');
    drawer.innerHTML = '<header><div><span class="subtle">事件紀錄</span><h3 id="auditDetailTitle">稽核詳情</h3></div><button class="btn btn-outline-secondary" type="button" data-close aria-label="關閉詳情">關閉</button></header><div id="auditDetailContent"></div>';
    document.body.append(drawer);
    drawer.querySelector('[data-close]').onclick = () => drawer.close();
    drawer.addEventListener('click', e => { if (e.target === drawer && e.clientX < drawer.getBoundingClientRect().left) drawer.close(); });
    let appliedKeyword = '';
    let appliedFilters = { start: '', end: '', type: '', outcome: '' };
    function filteredAudit() {
      const { start, end, type, outcome } = appliedFilters;
      return auditLogs.map(prepareAudit).filter(log => (!start || log.date >= start) && (!end || log.date <= end) && (!type || log.type === type) && (!outcome || log.result === outcome) && [log.user, log.unit, log.target, log.eventId, log.traceId, log.type, log.action].join(' ').toLowerCase().includes(appliedKeyword)).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    }
    function refreshAudit() { currentAuditPage = 1; renderAuditTable(); }
    byId('auditSearchForm').addEventListener('submit', e => { e.preventDefault(); appliedKeyword = byId('auditKeyword').value.trim().toLowerCase(); refreshAudit(); });
    byId('auditKeyword').addEventListener('input', e => { if (!e.target.value) { appliedKeyword = ''; refreshAudit(); } });
    filters.addEventListener('submit', e => {
      e.preventDefault();
      const next = { start: byId('auditStart').value, end: byId('auditEnd').value, type: byId('auditType').value, outcome: byId('auditOutcome').value };
      if (next.start && next.end && next.start > next.end) {
        byId('auditFilterError').textContent = '結束日期不可早於開始日期';
        byId('auditEnd').focus();
        return;
      }
      byId('auditFilterError').textContent = '';
      appliedFilters = next;
      appliedKeyword = byId('auditKeyword').value.trim().toLowerCase();
      refreshAudit();
    });
    auditTableBody.addEventListener('click', e => {
      const button = e.target.closest('[data-audit-detail]');
      if (!button) return;
      const log = auditLogs.find(l => l.eventId === button.dataset.auditDetail);
      const row = (label, value) => '<div class="audit-detail-field"><dt>' + escapeHtml(label) + '</dt><dd>' + escapeHtml(String(value ?? '未記錄')) + '</dd></div>';
      const copyRow = (label, value) => '<div class="audit-detail-field"><dt>' + label + '</dt><dd><code>' + escapeHtml(value) + '</code><button type="button" class="btn btn-sm btn-outline-secondary" data-copy="' + escapeHtml(value) + '">複製</button></dd></div>';
      const diffValue = value => Array.isArray(value)
        ? '<ul class="audit-diff-lines">' + value.map(entry => '<li>' + escapeHtml(entry.text) +
          '<small>' + escapeHtml(entry.period) + '</small></li>').join('') + '</ul>'
        : '<p>' + escapeHtml(value) + '</p>';
      let detail = Object.entries(log.details || {}).filter(([key]) => !['修改前值', '修改後值'].includes(key)).map(([key, value]) => row(key, value)).join('');
      if (log.details && '修改前值' in log.details) detail += '<div class="audit-diff"><div><span>修改前</span>' +
        diffValue(log.details['修改前值']) + '</div><div><span>修改後</span>' + diffValue(log.details['修改後值']) + '</div></div>';
      byId('auditDetailContent').innerHTML = '<p class="audit-demo-note-"> </p><dl>' + row('時間', log.date + ' ' + log.time) + row('使用者／單位', log.user + '／' + log.unit) + row('事件類型', log.type) + row('操作', log.action) + row('對象', log.target) + row('結果', log.result) + copyRow('事件識別碼', log.eventId) + copyRow('追蹤識別碼', log.traceId) + '</dl><h4>事件內容</h4><dl>' + (detail || '<p class="subtle">此筆既有示範紀錄未記錄詳細內容。</p>') + '</dl>';
      drawer.showModal();
    });
    drawer.addEventListener('click', async e => {
      const button = e.target.closest('[data-copy]'); if (!button) return;
      try { await navigator.clipboard.writeText(button.dataset.copy); button.textContent = '已複製'; }
      catch { App.showToast('無法自動複製，請選取識別碼後複製。'); }
    });

    function renderAuditTable() {
      const logs = filteredAudit().sort(compareAuditLogs);
      syncAuditSortControls();
      const totalPages = Math.max(1, Math.ceil(logs.length / AUDIT_PAGE_SIZE));
      currentAuditPage = Math.min(Math.max(currentAuditPage, 1), totalPages);
      const startIndex = (currentAuditPage - 1) * AUDIT_PAGE_SIZE;
      const pageLogs = logs.slice(startIndex, startIndex + AUDIT_PAGE_SIZE);
      document.getElementById("auditResultCount").textContent = logs.length + " 筆紀錄";
      document.getElementById("auditEmpty").hidden = logs.length > 0;
      auditTableBody.innerHTML = pageLogs.map(function (log) {
        return "<tr>" +
          "<td>" + escapeHtml(log.time) + '<span class="doc-sub">' + escapeHtml(log.date.replaceAll("-", "/")) + "</span></td>" +
          '<td><div class="audit-user"><strong>' + escapeHtml(log.user) + "</strong><span>" + escapeHtml(log.unit) + "</span></div></td>" +
          '<td><span class="audit-action">' + escapeHtml(log.action) + '</span><span class="audit-module">' + escapeHtml(log.type) + "</span></td>" +
          "<td>" + escapeHtml(log.target) + "</td>" +
          '<td><span class="badge-status ' + getStatusClass(log.result) + '">' + escapeHtml(log.result) + "</span></td>" +
          '<td><button type="button" class="btn btn-sm btn-outline-secondary audit-detail-button" data-audit-detail="' + escapeHtml(log.eventId) + '">查看詳情</button></td></tr>';
      }).join("");
      auditPageSummary.textContent = "第 " + (logs.length ? startIndex + 1 : 0) + "–" + (startIndex + pageLogs.length) + " 筆，共 " + logs.length + " 筆";
      auditPrevPage.disabled = currentAuditPage === 1;
      auditNextPage.disabled = currentAuditPage === totalPages;
      auditPageNumbers.innerHTML = Array.from({ length: totalPages }, function (_, index) {
        const pageNumber = index + 1;
        const isCurrent = pageNumber === currentAuditPage;
        return '<button class="btn btn-sm audit-page-button' + (isCurrent ? " active" : "") + '" data-audit-page="' +
          pageNumber + '" type="button" aria-label="第 ' + pageNumber + ' 頁" aria-current="' +
          (isCurrent ? "page" : "false") + '">' + pageNumber + "</button>";
      }).join("");
      App.renderIcons();
    }

    function getFilteredAccounts() {
      const search = document.getElementById("accountSearch").value.trim().toLowerCase();
      const status = document.getElementById("accountStatus").value;
      return accounts.filter(function (account) {
        const searchText = [account.email, account.name, accountUnit(account), account.jobTitle, accountRoleLabel(account), accountScopeLabel(account)].join(" ").toLowerCase();
        return (!search || searchText.includes(search)) && (!status || account.status === status);
      });
    }

    function renderAccountTable() {
      const filteredAccounts = getFilteredAccounts();
      const today = Delegation.today();
      const summaries = new Map();
      for (const period of periods) {
        if (period.end < today) continue;
        const principal = getAccount(period.sourceId);
        for (const id of period.proxyIds) {
          const proxy = getAccount(id);
          const description = describeDelegation(proxy?.name || id, principal, period.sourceId);
          const state = Delegation.status(period, principal, proxy, today);
          const status = state + (period.pendingScopeIds.length && state !== '權限待確認' ? ' · 權限待確認' : '');
          const summary = '<li>' + escapeHtml(description) + '<small><span>' +
            escapeHtml(period.start.replaceAll('-', '/')) + '</span> 至 <span>' +
            escapeHtml(period.end.replaceAll('-', '/')) + '</span> · <span>' + escapeHtml(status) + '</span></small></li>';
          for (const accountId of new Set([period.sourceId, id])) {
            if (!summaries.has(accountId)) summaries.set(accountId, []);
            summaries.get(accountId).push(summary);
          }
        }
      }
      document.getElementById("accountResultCount").textContent = filteredAccounts.length + " 筆";
      document.getElementById("accountEmpty").hidden = filteredAccounts.length > 0;
      accountTableBody.innerHTML = filteredAccounts.map(function (account) {
        const summary = summaries.get(account.id);
        return '<tr data-account-id="' + escapeHtml(account.id) + '"><td class="account-identity"><strong>' + escapeHtml(account.name) +
          "</strong><span>" + escapeHtml(account.email || "尚未設定 Email") + "</span></td><td>" + escapeHtml(accountUnit(account)) + "</td><td>" +
          escapeHtml(account.jobTitle || "—") + "</td><td>" + escapeHtml(accountRoleLabel(account)) + "</td><td>" +
          escapeHtml(accountScopeLabel(account)) + '</td><td class="account-delegation-cell">' +
          (summary ? '<ul>' + summary.join('') + '</ul>' : '<span class="subtle">—</span>') + '</td><td>' +
          escapeHtml(account.lastLogin) + '</td><td><span class="badge-status ' +
          getStatusClass(account.status) + '">' + escapeHtml(account.status) + '</span></td><td><div class="account-actions">' +
          '<button class="icon-btn edit-account" type="button" aria-label="編輯 ' +
          escapeHtml(account.name) + '"><i data-lucide="pencil"></i></button>' +
          '<button class="btn btn-sm btn-outline-secondary account-scope" type="button">查看權限</button></div></td></tr>';
      }).join("");
      App.renderIcons();
    }

    function renderOrganizationBranch(node) {
      const list = node.children.every(child => child.type === 'leaf') ? '<ul class="organization-members">' : '<ul>';
      const children = node.children.length
        ? list + node.children.map(renderOrganizationBranch).join("") + "</ul>"
        : "";
      return '<li><button class="organization-node" data-organization-id="' + node.id +
        '" type="button">' + escapeHtml(node.name) + "</button>" + children + "</li>";
    }

    function scopeGroup(title, labels, emptyMessage, blocked = false) {
      const chipClass = blocked ? 'scope-chip scope-chip--blocked' : 'scope-chip';
      const chips = labels.map(label => '<span class="' + chipClass + '">' + escapeHtml(label) + '</span>').join('');
      return '<div class="scope-group"><h4>' + title + '</h4><div class="scope-chips">' +
        (chips || '<span class="subtle">' + emptyMessage + '</span>') + '</div></div>';
    }

    function renderScopeMembers(nodes, visibleIds) {
      const membersByOrganization = new Map();
      for (const account of accounts) {
        if (!visibleIds.has(account.orgId)) continue;
        if (!membersByOrganization.has(account.orgId)) membersByOrganization.set(account.orgId, []);
        membersByOrganization.get(account.orgId).push(account);
      }
      const groups = nodes.filter(node => visibleIds.has(node.id) &&
        (membersByOrganization.has(node.id) || node.id === selectedOrganizationId));
      const list = groups.map(node => {
        const members = membersByOrganization.get(node.id) || [];
        const isSelected = node.id === selectedOrganizationId;
        return `<div class="scope-member-group${isSelected ? ' scope-member-group--selected' : ''}">
          <dt>${escapeHtml(node.name)}${isSelected ? '<span class="scope-member-selection">目前選取</span>' : ''}</dt>
          <dd>${members.length ? `<ul>${members.map(member => `<li>
            <span>${escapeHtml(member.name)}</span>
            <small>${escapeHtml(accountRoleLabel(member) + (member.status === '啟用' ? '' : ' · ' + member.status))}</small>
          </li>`).join('')}</ul>` : '<span class="subtle">目前沒有成員。</span>'}</dd>
        </div>`;
      }).join('');
      return `<section class="scope-members">
        <h4>科股成員</h4>
        ${list ? '<dl>' + list + '</dl>' : '<p class="subtle mb-0">此查閱範圍內沒有成員。</p>'}
      </section>`;
    }

    function renderScopePreview() {
      const account = getAccount(scopeAccountId);
      const path = findOrganizationPath(organization, selectedOrganizationId);
      const selectedNode = path.at(-1);
      const nodes = flattenOrganization(organization);
      const roleAccount = matrixPreview?.role === 'case_officer' ? getAccount(matrixPreview.selection) : null;
      const sampleAccount = roleAccount || (matrixPreview ? {
        systemRole: matrixPreview.role, sectionId: matrixPreview.selection, status: '啟用',
      } : null);
      const { own, delegated, total } = account
        ? Delegation.effectiveScope(account, accounts, periods, readOwnScope)
        : { own: [], delegated: [], total: readOwnScope(sampleAccount) };
      const visibleIds = new Set(total);
      const blockedNodes = nodes.filter(node => node.type === 'leaf' && !visibleIds.has(node.id));
      const showAccess = Boolean(account || matrixPreview);
      byId('scopePreviewHeading').textContent = showAccess ? '可查看資料範圍' : '所選組織';
      byId('organizationLegend').hidden = !showAccess;
      organizationTree.querySelectorAll('.organization-node').forEach(button => {
        const id = button.dataset.organizationId;
        const isSelected = id === selectedOrganizationId;
        const isAccessible = visibleIds.has(id);
        button.classList.toggle('active', isSelected);
        button.classList.toggle('organization-node--accessible', showAccess && isAccessible);
        if (isSelected) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
        if (showAccess && nodes.some(node => node.id === id && node.type === 'leaf')) {
          button.setAttribute('aria-label', button.textContent + '，' + (isAccessible ? '可查閱' : '不可查閱'));
        }
        else button.removeAttribute('aria-label');
      });
      const nodePath = escapeHtml(path.map(node => node.name).join(' › '));
      const summary = account
        ? '<div class="scope-selected"><small>目前檢視的帳號</small><strong>' + escapeHtml(account.name) +
          '</strong><span>' + escapeHtml(accountUnit(account) + '｜' + accountRoleLabel(account)) + '</span>' +
          '<small class="mt-2">目前選取節點</small><span>' + nodePath + '</span>' +
          '<button class="btn btn-sm btn-outline-secondary mt-2" type="button" data-clear-account-scope>返回組織預覽</button></div>'
        : matrixPreview
          ? '<div class="scope-selected"><small>角色範圍預覽</small><strong>' +
            escapeHtml(Policy.systemRoles.find(role => role.id === matrixPreview.role).name) + '</strong>' +
            (roleAccount ? '<span>' + escapeHtml(roleAccount.name) + '</span>' : '') +
            '<button class="btn btn-sm btn-outline-secondary mt-2" type="button" data-clear-account-scope>返回組織預覽</button></div>'
          : '<div class="scope-selected"><small>目前選取節點</small><strong>' +
          escapeHtml(selectedNode.name) + '</strong><span>' + nodePath + '</span></div>';
      const pending = account && periods.some(period => period.end >= Delegation.today() && period.pendingScopeIds.length &&
        (period.sourceId === account.id || period.proxyIds.includes(account.id)));
      const groups = account
        ? scopeGroup('原有查閱範圍', own.map(scopeLabel), account.systemRole ? '無原有查閱範圍' : '舊角色或組織權限待確認') +
          scopeGroup('代理取得的查閱範圍', delegated.map(scopeLabel), '目前沒有代理查閱權限') +
          scopeGroup('實際可查閱範圍', total.map(scopeLabel), '無案件查閱權限') +
          (pending ? '<p class="subtle mb-0">部分休假代理的舊查閱範圍待確認。</p>' : '') +
          scopeGroup('不可查閱的承辦節點', blockedNodes.map(node => scopeLabel(node.id)), '無其他限制', true)
        : matrixPreview ? scopeGroup('角色可查閱的承辦節點', total.map(scopeLabel),
          matrixPreview.role === 'section_viewer' ? '請在角色權限矩陣選擇科別。' :
          matrixPreview.role === 'case_officer' ? '請在角色權限矩陣選擇承辦帳號。' : '無案件查閱權限。') : '';
      const rosterIds = showAccess ? new Set(visibleIds) : new Set(flattenOrganization(selectedNode).map(node => node.id));
      if (account && own.length) rosterIds.add(account.orgId);
      byId('scopePreview').innerHTML = summary + groups + renderScopeMembers(nodes, rosterIds);
      App.renderIcons();
    }

    function selectOrganization(nodeId, accountId = null) {
      selectedOrganizationId = findOrganizationNode(organization, nodeId) ? nodeId : organization.id;
      scopeAccountId = accountId;
      if (matrixPreview) {
        matrixPreview = null;
        renderMatrixControls();
      }
      organizationTree.innerHTML = "<ul>" + renderOrganizationBranch(organization) + "</ul>";
      renderScopePreview();
      if (editing) updateEditor();
    }

    function updateEditor() {
      const node = findOrganizationNode(organization, selectedOrganizationId);
      const assigned = accounts.some(account => account.orgId === node.id || account.sectionId === node.id || account.officerScopes?.includes(node.id));
      const restriction = node === organization ? "根節點須保留。" :
        node.children.length ? "請先處理下層節點，再刪除此節點。" :
          assigned ? "已有帳號隸屬此節點，無法刪除。" : "";
      byId("orgSelection").textContent = "選取節點：" + node.name;
      byId("orgAdd").disabled = node.type === "leaf";
      byId("orgDelete").disabled = Boolean(restriction);
      byId("orgStatus").textContent = (dirty ? "有尚未儲存的變更。 " : "") + restriction;
      byId("orgSave").disabled = !dirty;
      byId("orgNameForm").hidden = true;
      nameMode = "";
    }

    function setEditing(active) {
      editing = active;
      dirty = false;
      organization = active ? JSON.parse(JSON.stringify(saved)) : saved;
      if (!findOrganizationNode(organization, selectedOrganizationId)) selectedOrganizationId = organization.id;
      byId("organizationEditor").hidden = !active;
      byId("editOrganization").disabled = active;
      byId("editOrganization").setAttribute("aria-expanded", String(active));
      selectOrganization(selectedOrganizationId);
    }

    // 編輯按鈕暫時註解時，不綁定事件，避免中斷頁面初始化。
    if (byId("editOrganization")) {
      byId("editOrganization").onclick = () => setEditing(true);
    }
    byId("orgCancel").onclick = () => {
      if (!dirty || global.confirm("放棄這次編輯的所有變更？")) setEditing(false);
    };
    function openNameForm(mode) {
      const node = findOrganizationNode(organization, selectedOrganizationId);
      nameMode = mode;
      byId("orgNameLabel").textContent = mode === "add" ? "在「" + node.name + "」下新增節點" : "修改「" + node.name + "」的名稱";
      byId("orgName").value = mode === "add" ? "" : node.name;
      byId("orgNameForm").hidden = false;
      byId("orgSave").disabled = true;
      byId("orgName").focus();
    }
    byId("orgAdd").onclick = () => openNameForm("add");
    byId("orgRename").onclick = () => openNameForm("rename");
    byId("orgNameForm").onsubmit = event => {
      event.preventDefault();
      const name = byId("orgName").value.trim();
      const path = findOrganizationPath(organization, selectedOrganizationId);
      const node = path.at(-1);
      const siblings = nameMode === "add" ? node.children : path.at(-2)?.children || [];
      if (!name || siblings.some(other => other.name === name && (nameMode === "add" || other !== node))) {
        byId("orgStatus").textContent = "請輸入名稱，並避免同一層節點重名。";
        return;
      }
      if (nameMode === "add") {
        const id = "node-" + Array.from(global.crypto.getRandomValues(new Uint32Array(4))).join("-");
        const type = { department: 'section', section: node.id === 'cross_strait' ? 'leaf' : 'division', division: 'leaf' }[node.type];
        if (!type) return;
        node.children.push({ id, name, type, enabled: true, children: [] });
        selectedOrganizationId = id;
      } else {
        node.name = name;
      }
      dirty = true;
      selectOrganization(selectedOrganizationId);
    };
    byId("orgDelete").onclick = () => {
      const path = findOrganizationPath(organization, selectedOrganizationId);
      const node = path.at(-1);
      if (byId("orgDelete").disabled || !global.confirm("從這份草稿刪除「" + node.name + "」？")) return;
      const parent = path.at(-2);
      parent.children = parent.children.filter(child => child !== node);
      dirty = true;
      selectOrganization(parent.id);
    };
    byId("orgSave").onclick = () => {
      try {
        if (localStorage.getItem(key) !== originalValue || localStorage.getItem(accountKey) !== storedAccounts) {
          byId("orgStatus").textContent = "另一個分頁已更新帳號或組織階層，請重新載入後再編輯。";
          return;
        }
        const value = JSON.stringify(organization);
        localStorage.setItem(key, value);
        originalValue = value;
      } catch {
        byId("orgStatus").textContent = "瀏覽器無法儲存，草稿仍保留在此頁。";
        return;
      }
      saved = organization;
      setEditing(false);
      renderAccountTable();
      App.showToast("組織階層已儲存在此瀏覽器。");
    };

    function activateAdminTab(tabName) {
      document.querySelectorAll("[data-admin-tab]").forEach(function (button) {
        const isActive = button.dataset.adminTab === tabName;
        button.classList.toggle("active", isActive);
        button.setAttribute("aria-selected", String(isActive));
      });
      document.querySelectorAll(".admin-tab-panel").forEach(function (panel) {
        const isActive = panel.id === "admin-" + tabName;
        panel.classList.toggle("active", isActive);
        panel.hidden = !isActive;
      });
    }

    ["accountSearch", "accountStatus"].forEach(function (id) {
      const element = document.getElementById(id);
      element.addEventListener(element.tagName === "INPUT" ? "input" : "change", renderAccountTable);
    });

    accountTableBody.addEventListener("click", function (event) {
      const account = getAccount(event.target.closest('tr')?.dataset.accountId);
      if (!account) return;
      if (event.target.closest(".account-scope")) {
        activateAdminTab("permission-rules");
        selectOrganization(account.orgId, account.id);
      }
      if (event.target.closest(".edit-account")) openAccount(account);
    });

    organizationTree.addEventListener("click", function (event) {
      const nodeButton = event.target.closest(".organization-node");
      if (!nodeButton) return;
      selectedOrganizationId = nodeButton.dataset.organizationId;
      renderScopePreview();
      if (editing) updateEditor();
    });

    byId('scopePreview').addEventListener('click', event => {
      if (!event.target.closest('[data-clear-account-scope]')) return;
      scopeAccountId = null;
      matrixPreview = null;
      renderMatrixControls();
      renderScopePreview();
      organizationTree.querySelector('[aria-current="true"]')?.focus();
    });

    document.querySelectorAll("[data-admin-tab]").forEach(function (button) {
      button.addEventListener("click", function () { activateAdminTab(button.dataset.adminTab); });
    });
    document.getElementById("addAccount").addEventListener("click", function () {
      openAccount(null);
    });
    document.getElementById("exportAuditLog").addEventListener("click", function () {
      const logs = filteredAudit();
      if (!logs.length) { App.showToast('目前沒有可匯出的紀錄。'); return; }
      const cell = value => '"' + String(value ?? '').replace(/^[=+@-]/, "'$&").replaceAll('"', '""') + '"';
      const rows = [['時間', '使用者', '單位', '事件類型', '操作', '對象', '結果', '事件識別碼', '追蹤識別碼', '事件內容'], ...logs.map(l => [l.date + ' ' + l.time, l.user, l.unit, l.type, l.action, l.target, l.result, l.eventId, l.traceId, JSON.stringify(l.details || {})])];
      const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a'); a.href = url; a.download = 'audit-log.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      App.showToast('已匯出 ' + logs.length + ' 筆稽核紀錄。');
    });
    auditPrevPage.addEventListener("click", function () {
      currentAuditPage -= 1;
      renderAuditTable();
    });
    auditNextPage.addEventListener("click", function () {
      currentAuditPage += 1;
      renderAuditTable();
    });
    auditPageNumbers.addEventListener("click", function (event) {
      const pageButton = event.target.closest("[data-audit-page]");
      if (!pageButton) return;
      currentAuditPage = Number(pageButton.dataset.auditPage);
      renderAuditTable();
    });
    const matrix = document.querySelector('.permission-matrix');
    const matrixControls = byId('rolePreviewControls');
    const matrixChoice = byId('rolePreviewChoice');
    function renderMatrixControls() {
      matrix.querySelectorAll('[data-role-preview]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.rolePreview === matrixPreview?.role));
      });
      const role = matrixPreview?.role;
      matrixControls.hidden = role !== 'section_viewer' && role !== 'case_officer';
      if (matrixControls.hidden) {
        matrixChoice.replaceChildren();
        return;
      }
      const section = role === 'section_viewer';
      const choices = section
        ? flattenOrganization(saved).filter(node => node.type === 'section').map(node => [node.id, node.name])
        : accounts.filter(account => account.systemRole === 'case_officer' && account.status === '啟用')
          .map(account => [account.id, account.name + '｜' + accountUnit(account)]);
      const label = section ? '預覽科別' : '預覽承辦帳號';
      matrixChoice.innerHTML = `<label class="form-label" for="rolePreviewSelection">${label}</label>
        <select class="form-select form-select-sm" id="rolePreviewSelection"><option value="">請選擇</option>${choices.map(([id, text]) =>
          `<option value="${escapeHtml(id)}" ${matrixPreview.selection === id ? 'selected' : ''}>${escapeHtml(text)}</option>`).join('')}</select>`;
    }
    function showMatrixScope() {
      const nodeId = matrixPreview.role === 'section_viewer' ? matrixPreview.selection :
        getAccount(matrixPreview.selection)?.orgId || organization.id;
      if (findOrganizationNode(organization, nodeId)) selectedOrganizationId = nodeId;
      renderScopePreview();
      organizationTree.scrollIntoView({ block: 'nearest' });
    }
    matrix.addEventListener('click', event => {
      const button = event.target.closest('[data-role-preview]');
      if (!button) return;
      scopeAccountId = null;
      matrixPreview = { role: button.dataset.rolePreview, selection: '' };
      renderMatrixControls();
      if (matrixControls.hidden) showMatrixScope();
      else {
        renderScopePreview();
        byId('rolePreviewSelection').focus();
      }
    });
    matrixChoice.addEventListener('change', event => {
      matrixPreview.selection = event.target.value;
      showMatrixScope();
    });
    function readRolePermissions() {
      const table = document.querySelector('.permission-matrix');
      if (!table) return '未提供角色權限矩陣';
      const headings = Array.from(table.querySelectorAll('thead th')).slice(1).map(el => el.textContent.trim());
      return Array.from(table.querySelectorAll('tbody tr')).map(row => {
        const role = row.querySelector('[data-role-preview]').textContent.trim();
        const values = Array.from(row.querySelectorAll('td')).map((cell, i) => {
          if (cell.hasAttribute('data-role-scope')) return headings[i] + '：' + cell.textContent.trim();
          const input = cell.querySelector('input[type="checkbox"]');
          const allowed = input ? input.checked : cell.textContent.includes('✓');
          return headings[i] + '：' + (allowed ? '允許' : '不允許');
        });
        return role + '｜' + values.join('、');
      }).join('\n');
    }
    let savedRolePermissions = readRolePermissions();
    document.getElementById("saveRolePermissions").addEventListener("click", function () {
      const next = readRolePermissions();
      recordAccount('儲存角色權限設定（示範）', { id: '角色權限矩陣', name: '角色權限矩陣' }, '', {
        '設定項目': '角色功能權限', '修改前值': savedRolePermissions, '修改後值': next,
        '儲存結果': next === savedRolePermissions ? '設定與前次相同；記錄本次儲存操作' : '本次頁面設定已更新（示範）'
      });
      savedRolePermissions = next;
      App.showToast('角色權限設定儲存示範完成，已新增稽核紀錄。');
    });

    const Security = global.AccountSecurity;
    function recordAccount(action, account, detail, details) {
      const now = new Date();
      auditLogs.unshift({
        date: now.toLocaleDateString('sv-SE'), time: now.toLocaleTimeString('zh-TW', { hour12: false }), user: '目前管理員（示範）', unit: '系統管理', module: '帳號管理', action,
        target: (account.email || account.id) + '｜' + (detail || account.name) + '｜IP：未取得（示範）', result: '成功', details: details || { '帳號或設定對象': account.email || account.id, '操作內容': detail || account.name }, demo: true
      });
      currentAuditPage = 1;
      renderAuditTable();
    }
    App.openPasswordChange = () => {
      const credentials = global.DemoCredentials;
      let profile = null;
      let account = null;
      try {
        profile = credentials.sessionProfile();
        if (profile?.email) account = credentials.currentAccount();
      } catch { /* Direct preview uses the demo profile. */ }
      const email = profile?.email || getAccount('wang.xm')?.email || byId('sessionAccountEmail').textContent.trim();
      Security.password('change', account || email, id => {
        recordAccount('密碼變更（流程示範）', profile || { id, name: id, email });
        App.showToast(account ? '示範密碼已變更。' : '密碼變更流程示範完成，已加入示範日誌；未變更真實密碼。');
      }, { manageCredential: Boolean(account) });
    };

    function readAccountAssignment(form) {
      const systemRole = form.elements.role.value === 'pending' ? '' : form.elements.role.value;
      return {
        systemRole,
        sectionId: systemRole === 'section_viewer' ? form.elements.sectionScope.value : '',
        officerScopes: systemRole === 'case_officer' ?
          [...form.querySelectorAll('[name="officerScope"]:checked')].map(input => input.value) : [],
      };
    }

    function setupDelegationEditor(form, account) {
      const section = form.querySelector('[data-delegation]');
      const outgoing = section.querySelector('[data-outgoing]');
      const incoming = section.querySelector('[data-incoming]');
      const add = section.querySelector('[data-add-period]');
      const editor = section.querySelector('[data-period-editor]');
      const list = editor.querySelector('[data-proxy-list]');
      const preview = editor.querySelector('[data-period-preview]');
      const error = editor.querySelector('[data-period-error]');
      const { proxyPrincipal, proxyGroup, proxySearch, proxyStart, proxyEnd } = form.elements;
      const original = periods;
      let draft = original.slice();
      let editingPeriod = null;
      let editingReceived = false;
      let selected = new Set();

      const source = () => ({
        ...getAccount(account.id),
        orgId: form.elements.organization.value,
        ...readAccountAssignment(form),
      });
      const periodDates = period => period.start + ' 至 ' + period.end;
      const editorPrincipal = () => editingReceived ? getAccount(proxyPrincipal.value) : source();
      const periodId = () => Array.from(global.crypto.getRandomValues(new Uint32Array(4))).join('-');
      const person = id => {
        const proxy = getAccount(id);
        return proxy ? escapeHtml(proxy.name + '（' + accountUnit(proxy) + '／' + accountRoleLabel(proxy) + '）') : escapeHtml(id);
      };
      const addedScope = (ids, proxy) => {
        const own = readOwnScope(proxy);
        const extra = ids.filter(id => !own.includes(id));
        return extra.length ? extra.map(id => escapeHtml(scopeLabel(id))).join('、') : '沒有額外加開的資料';
      };

      function renderSummaries() {
        const today = Delegation.today();
        const assigned = draft.filter(period => period.sourceId === account.id);
        add.textContent = assigned.length ? '新增代理期間' : '設定代理';
        section.querySelector('[data-delegation-dirty]').hidden = JSON.stringify(original) === JSON.stringify(draft);
        outgoing.innerHTML = assigned.map(period => {
          const states = new Set(period.proxyIds.map(id => Delegation.status(period, source(), getAccount(id), today)));
          const state = states.size === 1 ? [...states][0] : '部分暫停';
          const canEdit = period.end >= today;
          return `<li class="delegation-period">
            <div><strong>由 ${period.proxyIds.map(id => escapeHtml(getAccount(id)?.name || id)).join('、')} 代理</strong>
              <small>${escapeHtml(periodDates(period))} · ${state}${period.pendingScopeIds.length && state !== '權限待確認' ? ' · 權限待確認' : ''}</small></div>
            ${canEdit ? `<button class="btn btn-sm btn-outline-secondary" type="button" data-edit-period="${escapeHtml(period.id)}" aria-label="編輯代理期間 ${escapeHtml(periodDates(period))}" ${editor.hidden ? '' : 'disabled'}>編輯代理</button>` : ''}
          </li>`;
        }).join('');
        const received = draft.filter(period => period.proxyIds.includes(account.id));
        incoming.hidden = !received.length;
        incoming.innerHTML = received.map(period => {
          const principal = getAccount(period.sourceId);
          const state = Delegation.status(period, principal, source(), today);
          const scope = Delegation.approvedScope(period, principal, readOwnScope);
          const currentScope = readOwnScope(principal);
          const needsReview = !period.pendingScopeIds.length && currentScope.some(id => !period.scopeIds.includes(id));
          const target = escapeHtml((principal?.name || period.sourceId) + '，' + periodDates(period));
          const disabled = editor.hidden ? '' : 'disabled';
          return `<li class="delegation-period">
            <div><strong>此帳號代理 ${escapeHtml(principal?.name || period.sourceId)}</strong>
              <small>${escapeHtml(periodDates(period))} · ${state}${period.pendingScopeIds.length && state !== '權限待確認' ? ' · 權限待確認' : ''}</small>
              <details><summary>檢視代理設定</summary>
                <p class="subtle">被代理人 ${person(period.sourceId)}</p>
                ${state === '生效中' || state === '尚未生效' ? '<p class="subtle">此筆代理可額外查閱 ' + addedScope(scope, source()) + '</p>' : ''}
                ${period.end >= today && needsReview ? '<p class="subtle">被代理人的查閱範圍有變更。編輯此代理可重新確認範圍。</p>' : ''}
              </details></div>
            <div class="delegation-period-actions">
              ${period.end >= today ? `<button class="btn btn-sm btn-outline-secondary" type="button" data-edit-received="${escapeHtml(period.id)}" aria-label="編輯代理 ${target}" ${disabled}>編輯代理</button>` : ''}
              <button class="btn btn-sm btn-outline-danger" type="button" data-delete-received="${escapeHtml(period.id)}" aria-label="刪除代理 ${target}" ${disabled}>刪除代理</button>
            </div>
          </li>`;
        }).join('');
      }

      function renderCandidates() {
        const query = proxySearch.value.trim().toLowerCase().split(/\s+/);
        const group = findOrganizationNode(saved, proxyGroup.value);
        const groupIds = group ? new Set(flattenOrganization(group).map(node => node.id)) : null;
        const candidates = accounts.filter(proxy => {
          const label = [proxy.email, proxy.name, accountUnit(proxy), proxy.jobTitle, accountRoleLabel(proxy)].join(' ').toLowerCase();
          return proxy.id !== account.id && ((proxy.status === '啟用' && proxy.systemRole !== 'system_admin') || selected.has(proxy.id)) &&
            (!groupIds || groupIds.has(proxy.orgId)) &&
            query.every(word => label.includes(word));
        });
        list.innerHTML = candidates.map(proxy => `<label class="delegation-option">
          <input class="form-check-input" type="checkbox" value="${escapeHtml(proxy.id)}" ${selected.has(proxy.id) ? 'checked' : ''}>
          <span><strong>${escapeHtml(proxy.name)}</strong> <small>${escapeHtml(accountUnit(proxy) + '｜' + accountRoleLabel(proxy))}${proxy.status === '啟用' ? '' : ' · ' + proxy.status}</small></span>
        </label>`).join('') || '<p class="subtle mb-0">沒有符合的代理人。</p>';
      }

      function renderDraftPreview() {
        const ids = readOwnScope(editorPrincipal());
        editor.querySelector('[data-proxy-count]').textContent = '已選 ' + selected.size + ' 人';
        preview.hidden = !selected.size;
        preview.querySelector('ul').innerHTML = [...selected].map(id =>
          '<li><strong>' + person(id) + '</strong><span>' + addedScope(ids, id === account.id ? source() : getAccount(id)) + '</span></li>').join('');
      }

      function closeEditor(focusId) {
        editor.hidden = true;
        add.hidden = false;
        renderSummaries();
        const editButtons = section.querySelectorAll('[data-edit-received], [data-edit-period]');
        const matching = [...editButtons].find(button => (button.dataset.editReceived || button.dataset.editPeriod) === focusId);
        (matching || add).focus();
      }

      function openEditor(period, received = false) {
        editingPeriod = period || null;
        editingReceived = received;
        selected = new Set(received ? [account.id] : period?.proxyIds);
        proxyGroup.value = '';
        proxySearch.value = '';
        proxyStart.value = period?.start || Delegation.today();
        proxyEnd.value = period?.end || '';
        error.hidden = true;
        add.hidden = true;
        editor.querySelector('[data-remove-period]').hidden = !period || received;
        editor.querySelector('[data-proxy-picker]').hidden = received;
        editor.querySelector('[data-principal-picker]').hidden = !received;
        if (received) {
          proxyPrincipal.innerHTML = accounts.filter(candidate => candidate.id !== account.id &&
            (candidate.id === period.sourceId || readOwnScope(candidate).length))
            .map(candidate => `<option value="${escapeHtml(candidate.id)}">${person(candidate.id)}</option>`).join('');
          proxyPrincipal.value = period.sourceId;
        }
        editor.hidden = false;
        renderSummaries();
        if (!received) renderCandidates();
        renderDraftPreview();
        (received ? proxyPrincipal : proxySearch).focus();
      }

      function replaceReceived(period, replacement) {
        const others = period.proxyIds.filter(id => id !== account.id);
        const next = [];
        if (others.length) next.push({ ...period, proxyIds: others });
        const edited = replacement && (others.length ? { ...replacement, id: periodId() } : replacement);
        if (edited) next.push(edited);
        draft = draft.flatMap(item => item.id === period.id ? next : [item]);
        return edited?.id;
      }

      function applyPeriod() {
        const start = proxyStart.value;
        const end = proxyEnd.value;
        const principal = editorPrincipal();
        const scopeIds = readOwnScope(principal);
        let message = '';
        let field;
        if (!selected.size || [...selected].some(id => {
          const proxy = getAccount(id);
          return proxy?.status !== '啟用' || proxy.systemRole === 'system_admin';
        })) {
          message = editingReceived ? '代理人帳號須為啟用狀態。' : '請至少選擇一位啟用中的代理人，並移除無法使用的帳號。';
          if (!editingReceived) field = proxySearch;
        } else if (!periodDatePattern.test(start) || !periodDatePattern.test(end) || end < start || end < Delegation.today()) {
          message = '請填寫有效的代理期間，結束日須為今天或之後，且不得早於開始日。';
          field = start ? proxyEnd : proxyStart;
        } else if (!scopeIds.length) {
          message = '被代理人目前沒有可提供代理查閱的資料範圍。請確認組織、角色與帳號狀態。';
          if (editingReceived) field = proxyPrincipal;
        }
        if (message) {
          error.textContent = message;
          error.hidden = false;
          field?.focus();
          return false;
        }
        const id = editingPeriod?.id || periodId();
        const period = { id, sourceId: principal.id, proxyIds: [...selected], start, end, scopeIds, pendingScopeIds: [] };
        let focusId = id;
        if (editingReceived) {
          const before = { ...editingPeriod, proxyIds: [account.id] };
          if (JSON.stringify(before) !== JSON.stringify(period)) focusId = replaceReceived(editingPeriod, period);
        } else {
          draft = editingPeriod ? draft.map(item => item.id === id ? period : item) : [...draft, period];
        }
        closeEditor(focusId);
        return true;
      }

      add.onclick = () => openEditor();
      outgoing.onclick = event => {
        const id = event.target.closest('[data-edit-period]')?.dataset.editPeriod;
        if (id) openEditor(draft.find(period => period.id === id));
      };
      incoming.onclick = event => {
        const edit = event.target.closest('[data-edit-received]');
        const remove = event.target.closest('[data-delete-received]');
        if (edit) openEditor(draft.find(period => period.id === edit.dataset.editReceived), true);
        if (remove) {
          replaceReceived(draft.find(period => period.id === remove.dataset.deleteReceived), null);
          renderSummaries();
          (incoming.querySelector('button') || add).focus();
        }
      };
      proxyPrincipal.onchange = renderDraftPreview;
      proxyGroup.onchange = renderCandidates;
      proxySearch.oninput = renderCandidates;
      proxySearch.onkeydown = event => { if (event.key === 'Enter') event.preventDefault(); };
      list.onchange = event => {
        const checkbox = event.target;
        if (checkbox.checked) {
          selected.add(checkbox.value);
        } else {
          selected.delete(checkbox.value);
          if (getAccount(checkbox.value)?.status !== '啟用') renderCandidates();
        }
        error.hidden = true;
        renderDraftPreview();
      };
      form.elements.organization.addEventListener('change', renderDraftPreview);
      form.elements.role.addEventListener('change', renderDraftPreview);
      form.elements.sectionScope.addEventListener('change', renderDraftPreview);
      form.querySelector('[data-officer-scopes]').addEventListener('change', renderDraftPreview);
      editor.querySelector('[data-apply-period]').onclick = applyPeriod;
      editor.querySelector('[data-cancel-period]').onclick = () => closeEditor(editingPeriod?.id);
      editor.querySelector('[data-remove-period]').onclick = () => {
        draft = draft.filter(period => period.id !== editingPeriod.id);
        closeEditor();
      };
      renderSummaries();

      function describe(items, currentAccount) {
        const find = id => id === account.id ? currentAccount : getAccount(id);
        return items.flatMap(period => {
          const proxyIds = period.sourceId === account.id ? period.proxyIds : period.proxyIds.filter(id => id === account.id);
          if (!proxyIds.length) return [];
          const principal = find(period.sourceId);
          return proxyIds.map(id => ({
            text: describeDelegation(find(id)?.name || id, principal, period.sourceId),
            period: periodDates(period),
          }));
        });
      }
      return {
        refresh() {
          if (!editor.hidden) renderDraftPreview();
          renderSummaries();
        },
        prepare(nextAccount) {
          if (!editor.hidden && !applyPeriod()) return null;
          const sourceScope = new Set(readOwnScope({ ...source(), status: '啟用' }));
          const next = draft.map(period => {
            // 以原核准節點為上限，組織或角色調整只會縮小既有授權。
            if (period.sourceId !== account.id || period.end < Delegation.today()) return period;
            const scopeIds = period.scopeIds.filter(id => sourceScope.has(id));
            return { ...period, scopeIds };
          });
          return {
            periods: next,
            changed: JSON.stringify(original) !== JSON.stringify(next),
            before: describe(original, getAccount(account.id)),
            after: describe(next, nextAccount),
          };
        },
      };
    }

    function openAccount(account) {
      const existing = Boolean(account);
      const organizationNodes = flattenOrganization(saved).map(node => ({
        id: node.id,
        type: node.type,
        label: findOrganizationPath(saved, node.id).map(item => item.name).join('／'),
      }));
      const organizationOptions = selected => organizationNodes.map(({ id, label }) =>
        `<option value="${escapeHtml(id)}" ${selected === id ? 'selected' : ''}>${escapeHtml(label)}</option>`).join('');
      const d = Security.modal(existing ? '編輯帳號' : '新增帳號', `
        <form class="account-form">
          <label>姓名<input class="form-control" name="fullName" required maxlength="60" value="${escapeHtml(account?.name || '')}"></label>
          <label>帳號（Email）<input class="form-control" type="email" name="email" autocomplete="email" maxlength="254" value="${escapeHtml(account?.email || '')}" required></label>
          <label>所屬組織（科別／股別）<select class="form-select" name="organization" required><option value="">請選擇</option>
            ${organizationNodes.filter(node => node.type !== 'leaf').map(node =>
              `<option value="${escapeHtml(node.id)}" ${account?.orgId === node.id ? 'selected' : ''}>${escapeHtml(node.label)}</option>`).join('')}
            ${account && !organizationNodes.some(node => node.id === account.orgId && node.type !== 'leaf') ?
              `<option value="${escapeHtml(account.orgId)}" selected>${escapeHtml(account.unit)}（待確認）</option>` : ''}</select></label>
          <label>職稱<input class="form-control" name="jobTitle" maxlength="60" value="${escapeHtml(account?.jobTitle || '')}"></label>
          <div><label class="form-label" for="accountSystemRole">系統角色</label><select class="form-select" id="accountSystemRole" name="role" required><option value="">請選擇</option>${account && !account.systemRole ?
            '<option value="pending" selected>待確認</option>' : ''}${Policy.systemRoles.map(role =>
            `<option value="${role.id}" ${account?.systemRole === role.id ? 'selected' : ''}>${role.name}</option>`).join('')}</select></div>
          <p class="subtle mb-0" data-automatic-scope hidden></p>
          <div data-section-scope hidden><label class="form-label" for="accountSectionScope">查閱科別</label><select class="form-select" id="accountSectionScope" name="sectionScope"><option value="">請選擇</option>
            ${organizationNodes.filter(node => node.type === 'section' && readLeafIds(saved, node.id).length).map(node =>
              `<option value="${escapeHtml(node.id)}" ${account?.sectionId === node.id ? 'selected' : ''}>${escapeHtml(node.label)}</option>`).join('')}</select></div>
          <fieldset class="account-officer-scopes" data-officer-scopes hidden>
            <legend>承辦範圍</legend>
            <p class="subtle mb-0">可跨股選取多個承辦節點。</p>
            <div class="delegation-options">${organizationNodes.filter(node => node.type === 'leaf' && readLeafIds(saved, node.id).length).map(node =>
              `<label class="delegation-option"><input class="form-check-input" type="checkbox" name="officerScope" value="${escapeHtml(node.id)}"
                ${account?.officerScopes?.includes(node.id) ? 'checked' : ''}><span>${escapeHtml(node.label)}</span></label>`).join('')}</div>
          </fieldset>
          ${existing ? `<section class="account-delegation" data-delegation aria-label="休假代理">
            <div class="delegation-heading"><h4>休假代理</h4><button class="btn btn-sm btn-outline-primary" type="button" data-add-period aria-controls="accountPeriodEditor">設定代理</button></div>
            <ul class="delegation-periods" data-outgoing></ul>
            <ul class="delegation-periods" data-incoming hidden></ul>
            <p class="subtle mb-0" data-delegation-dirty role="status" hidden>代理設定有變更，請儲存帳號。</p>
            <fieldset class="delegation-editor" id="accountPeriodEditor" data-period-editor hidden>
              <legend class="visually-hidden">編輯代理期間</legend>
              <div class="delegation-dates">
                <label>開始日<input class="form-control" type="date" name="proxyStart"></label>
                <label>結束日<input class="form-control" type="date" name="proxyEnd"></label>
              </div>
              <p class="subtle mb-0">以臺灣時間計算，開始日與結束日均包含在內。</p>
              <label data-principal-picker hidden>被代理人<select class="form-select" name="proxyPrincipal"></select></label>
              <div data-proxy-picker>
                <div class="delegation-filters">
                  <label>組織群組<select class="form-select" name="proxyGroup"><option value="">全部組織</option>${organizationOptions()}</select></label>
                  <label>搜尋代理人<input class="form-control" type="search" name="proxySearch" placeholder="輸入姓名或帳號"></label>
                </div>
                <p class="subtle my-2" role="status" data-proxy-count></p>
                <div class="delegation-options" role="group" aria-label="可選的代理人" data-proxy-list></div>
              </div>
              <div class="delegation-preview" data-period-preview hidden>
                <strong>每位代理人額外可查閱的範圍</strong>
                <ul></ul>
                <p class="subtle mb-0">代理只加開查閱。儲存帳號後，將依所選期間生效。</p>
              </div>
              <p class="account-error" role="alert" data-period-error hidden></p>
              <div class="delegation-editor-actions">
                <button class="btn btn-sm btn-outline-danger me-auto" type="button" data-remove-period hidden>移除此期間</button>
                <button class="btn btn-sm btn-outline-secondary" type="button" data-cancel-period>取消編輯</button>
                <button class="btn btn-sm btn-outline-primary" type="button" data-apply-period>套用此期間</button>
              </div>
            </fieldset>
          </section>` : ''}
          <label>帳號狀態<input class="form-control" data-status readonly value="${escapeHtml(account?.status || '啟用')}"></label>
          ${existing ? '<div class="account-tool-buttons" data-tools></div><p class="subtle account-status-hint">狀態操作確認後立即生效，不會儲存尚未送出的資料修改。</p>' : ''}
          ${!existing ? '<p class="account-demo-note">新增後由正式服務提供初始密碼，首次登入強制變更。本示範不產生或寄送密碼。</p>' : ''}
          <p class="account-error" role="alert" data-account-error hidden></p>
          <div class="account-dialog-actions account-edit-footer"><button class="btn btn-outline-secondary" type="button" data-cancel>取消</button><button class="btn btn-primary" type="submit">${existing ? '儲存' : '新增帳號'}</button></div>
        </form>`);
      const form = d.querySelector('form');
      const error = d.querySelector('[data-account-error]');
      const sectionControl = form.querySelector('[data-section-scope]');
      const officerControl = form.querySelector('[data-officer-scopes]');
      const automaticScope = form.querySelector('[data-automatic-scope]');
      function updateScopeControls() {
        const role = form.elements.role.value;
        sectionControl.hidden = role !== 'section_viewer';
        form.elements.sectionScope.required = !sectionControl.hidden;
        officerControl.hidden = role !== 'case_officer';
        automaticScope.textContent = ({
          department_viewer: '資料查閱範圍為全司。',
          system_admin: '無案件查閱權限。',
          pending: '舊角色或組織權限待確認。',
        })[role] || '';
        automaticScope.hidden = !automaticScope.textContent;
        if (role === 'section_viewer' && !form.elements.sectionScope.value) {
          const path = findOrganizationPath(saved, form.elements.organization.value);
          form.elements.sectionScope.value = path?.find(node => node.type === 'section')?.id || '';
        }
      }
      form.elements.role.addEventListener('change', updateScopeControls);
      form.elements.organization.addEventListener('change', updateScopeControls);
      updateScopeControls();
      const delegation = existing ? setupDelegationEditor(form, account) : null;
      function showError(message) {
        error.textContent = message;
        error.hidden = !message;
      }
      function updateTools() {
        if (!account) return;
        d.querySelector('[data-status]').value = account.status;
        d.querySelector('[data-tools]').innerHTML = `
          <button class="btn btn-outline-secondary" type="button" data-operation="reset">重設密碼</button>
          ${account.status === '停用' ? '<button class="btn btn-outline-primary" type="button" data-operation="啟用">啟用帳號</button>' : '<button class="btn btn-outline-danger" type="button" data-operation="停用">停用帳號</button>'}
          ${account.status === '啟用' ? '<button class="btn btn-outline-danger" type="button" data-operation="鎖定">鎖定帳號</button>' : account.status === '鎖定' ? '<button class="btn btn-outline-primary" type="button" data-operation="解鎖">解除鎖定</button>' : ''}`;
      }
      updateTools();
      form.addEventListener('submit', e => {
        e.preventDefault();
        showError('');
        const name = form.elements.fullName.value.trim();
        const email = form.elements.email.value.trim().toLowerCase();
        if (!name || accounts.some(item => item.id !== account?.id && item.email === email)) {
          showError(!name ? '請填寫姓名。' : '此 Email 已有帳號，請使用其他 Email。');
          return;
        }
        const id = account?.id || 'user-' + global.crypto.randomUUID();
        const orgId = form.elements.organization.value;
        const assignment = readAccountAssignment(form);
        if (assignment.systemRole === 'case_officer' && !assignment.officerScopes.length) {
          showError('請至少指派一個承辦節點。');
          return;
        }
        const unit = findOrganizationPath(saved, orgId)?.map(node => node.name).join('／') || account?.unit || '';
        const jobTitle = form.elements.jobTitle.value.trim();
        const describeAccount = item => [item.name, accountUnit(item), item.jobTitle || '—', accountRoleLabel(item), accountScopeLabel(item)].join('／');
        const before = existing ? describeAccount(account) : '';
        const role = Policy.systemRoles.find(item => item.id === assignment.systemRole)?.name || account?.role || '';
        const next = { ...(account || { id, lastLogin: '尚未登入', status: '啟用' }), name, email, orgId, unit, jobTitle, role, ...assignment };
        const nextAccounts = existing ? accounts.map(item => item.id === id ? next : item) : [...accounts, next];
        const update = delegation?.prepare(next);
        if (delegation && !update) return;
        const failure = saveAccountState(nextAccounts, update?.periods || periods);
        if (failure) { showError(failure); return; }
        const after = describeAccount(next);
        if (before !== after || (account?.email || '') !== email) {
          recordAccount(existing ? '修改帳號' : '新增帳號', next, `${before ? '修改前：' + before + '；修改後：' : ''}${after}${existing && (account.email || '') !== email ? '；Email 已更新' : ''}`);
        }
        if (update?.changed) {
          recordAccount('更新休假代理設定', next, next.name, {
            '帳號或設定對象': email,
            '修改前值': update.before.length ? update.before : '未設定',
            '修改後值': update.after.length ? update.after : '未設定',
          });
        }
        renderAccountTable();
        renderScopePreview();
        d.close();
        App.showToast(update?.changed ? '休假代理設定已儲存。' : existing ? '帳號資料已更新。' : '已新增示範帳號，首次登入須變更預設密碼。');
      });
      d.addEventListener('click', e => {
        const action = e.target.closest('[data-operation]')?.dataset.operation;
        if (!action) return;
        if (action === 'reset') {
          Security.password('forgot', account.email, () => {
            recordAccount('密碼重設（流程示範）', account);
            App.showToast('流程示範完成，已加入示範日誌；未變更真實密碼。');
          });
          return;
        }
        const danger = action === '停用' || action === '鎖定';
        const message = action === '停用' ? '停用後，該使用者將無法登入系統。' : action === '鎖定' ? '鎖定後，該使用者將無法登入，需經解除鎖定。' : '確認後，該帳號將恢復啟用狀態。';
        const confirm = Security.modal('確認' + action + '帳號？', `<p>帳號：<strong>${escapeHtml(account.name)}（${escapeHtml(account.email || account.id)}）</strong></p><p class="${danger ? 'account-danger-note' : ''}">${message}</p><div class="account-dialog-actions"><button class="btn btn-outline-secondary" type="button" data-cancel autofocus>取消</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="button" data-confirm>確認${action}</button></div>`);
        confirm.querySelector('[data-confirm]').onclick = () => {
          const status = action === '解鎖' ? '啟用' : action;
          const failure = saveAccountState(accounts.map(item => item.id === account.id ? { ...item, status } : item), periods);
          if (failure) { confirm.close(); showError(failure); return; }
          account = getAccount(account.id);
          recordAccount(action + '帳號', account);
          renderAccountTable();
          renderScopePreview();
          updateTools();
          delegation.refresh();
          confirm.close();
          App.showToast('帳號已' + action + '（示範）。');
        };
      });
    }
    byId('accountPolicy').onclick = () => {
      const fields = [['length', '密碼最小長度', 8], ['classes', '字元類別數（四取三以上）', 3], ['history', '不得重複前幾次密碼', 3], ['age', '密碼效期（天，0 表示待設定）', 0], ['notice', '到期前提醒（天，0 表示待設定）', 0], ['failures', '連續登入失敗次數', 1], ['lock', '自動鎖定時間（分鐘）', 15], ['idle', '閒置登出（分鐘）', 1]];
      const d = Security.modal('帳密安全設定', `<p class="account-demo-note">本次展示設定；不會執行真實鎖定、強制登出或密碼效期控管。密碼效期及提前提醒天數待機關決定。</p><form class="account-form account-policy-form">${fields.map(([key, label, min]) => `<label>${label}<input class="form-control" name="${key}" type="number" required min="${min}" max="${key === 'classes' ? 4 : key === 'idle' ? 20 : 999}" step="1" value="${Security.policy[key]}"></label>`).join('')}<p class="account-error" role="alert" hidden></p><div class="account-dialog-actions"><button class="btn btn-outline-secondary" type="button" data-cancel>取消</button><button class="btn btn-primary" type="submit">儲存設定</button></div></form>`);
      d.querySelector('form').onsubmit = e => {
        e.preventDefault(); const form = e.target;
        const next = Object.fromEntries(fields.map(([key]) => [key, Number(form.elements.namedItem(key).value)]));
        if (next.notice && (!next.age || next.notice >= next.age)) { const error = d.querySelector('[role=alert]'); error.textContent = '提前提醒天數須小於已設定的密碼效期。'; error.hidden = false; return; }
        Object.assign(Security.policy, next); recordAccount('更新帳密安全設定（示範）', { id: '系統設定', name: JSON.stringify(next) }); d.close(); App.showToast('本次展示的帳密設定已更新。');
      };
    };

    renderAuditTable();
    renderAccountTable();
    selectOrganization(selectedOrganizationId);
    let previewDate = Delegation.today();
    global.setInterval(() => {
      const date = Delegation.today();
      if (date !== previewDate) {
        if (periods.length) renderAccountTable();
        if (scopeAccountId) renderScopePreview();
      }
      previewDate = date;
    }, 60_000);
  };
})(window);
