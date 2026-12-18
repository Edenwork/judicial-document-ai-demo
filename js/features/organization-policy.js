(function (global) {
  'use strict';

  const App = global.JudicialApp;
  function node(id, name, type, children = [], demoOnly = false) {
    return { id, name, type, children, demoOnly, enabled: true };
  }
  const numberedLeaves = (prefix, name, count) => Array.from({ length: count }, (_, index) =>
    node(prefix + '_' + String(index + 1).padStart(2, '0'), name + (index + 1), 'leaf'));
  const tree = node('department', '國兩司', 'department', [
    node('cross_strait', '兩岸科', 'section', numberedLeaves('cross_strait', '兩岸', 5)),
    node('international', '國際科', 'section', [
      node('america', '美洲股', 'division', numberedLeaves('america', '美洲', 3)),
      node('europe', '歐洲股', 'division', numberedLeaves('europe', '歐洲', 2)),
      node('africa', '非洲股', 'division', numberedLeaves('africa', '非洲', 3)),
      node('asia', '亞洲股', 'division', numberedLeaves('asia', '亞洲', 2)),
      node('oceania', '大洋洲股', 'division', numberedLeaves('oceania', '大洋洲', 2)),
    ]),
  ]);
  tree.version = 3;

  // Upgrade the previous built-in organization while retaining locally edited nodes.
  const oldNames = {
    cross_strait_01: '兩岸科承辦角色（示意）',
    asia_01: '亞一（示意）',
    europe_01: '歐一（示意）',
    america_01: '美一', america_02: '美二', america_03: '美三',
    oceania_01: '大洋洲股承辦角色（示意）',
    africa_01: '非洲股承辦角色（示意）',
  };
  const formerIds = new Set(['department', 'cross_strait', 'international', 'asia', 'europe', 'america', 'oceania', 'africa', ...Object.keys(oldNames)]);

  function upgradeTree(saved) {
    if (saved.version === tree.version) return saved;
    function upgrade(current, defaults) {
      if (oldNames[current.id] === current.name) {
        current.name = defaults.name;
        current.demoOnly = false;
      }
      for (const child of defaults.children) {
        const existing = current.children.find(item => item.id === child.id);
        if (existing) upgrade(existing, child);
        else if (!formerIds.has(child.id)) current.children.push(JSON.parse(JSON.stringify(child)));
      }
      const order = defaults.children.map(child => child.id);
      current.children.sort((a, b) => {
        const rank = id => order.includes(id) ? order.indexOf(id) : order.length;
        return rank(a.id) - rank(b.id);
      });
    }
    if (saved.version === 2) {
      const international = saved.children.find(child => child.id === 'international');
      if (international) {
        international.children = international.children.filter(child => child.id !== 'international_special');
        const asia = international.children.find(child => child.id === 'asia');
        if (asia) asia.children = asia.children.filter(child => child.id !== 'asia_taiwan_request');
      }
    } else {
      upgrade(saved, tree);
    }
    saved.version = tree.version;
    return saved;
  }
  const role = (id, name, type, scope) => ({ id, name, type, scope });
  const managers = [
    role('director', '司長', 'department_viewer', 'department'),
    role('deputy_director', '副司長', 'department_viewer', 'department'),
    role('senior_specialist', '專門委員', 'department_viewer', 'department'),
    role('cross_strait_chief', '兩岸科科長', 'section_viewer', 'cross_strait'),
    role('international_chief', '國際科科長', 'section_viewer', 'international'),
    role('system_admin', '系統管理員', 'system_admin', null),
  ];
  const legacyNodes = { directorate: 'department', 'cross-strait': 'cross_strait', americas: 'america' };
  const legacyAsianScopes = { 'wang.xm': 'asia', 'lin.se': 'southeast-asia' };
  const systemRoles = [
    { id: 'department_viewer', name: '司級主管' },
    { id: 'section_viewer', name: '科級主管' },
    { id: 'case_officer', name: '承辦人' },
    { id: 'system_admin', name: '系統管理員' },
  ];

  function roles(nodes) {
    return [...managers, ...nodes.filter(item => item.type === 'leaf')
      .map(item => role(item.id, item.name, 'case_officer', item.id))];
  }

  function migrateAccount(account, catalog) {
    if (typeof account.policyRole === 'string') return account;
    const orgId = legacyNodes[account.orgId] || account.orgId;
    let policyRole = '';
    if (Object.hasOwn(legacyAsianScopes, account.id)) policyRole = 'asia_01';
    else if (account.role === '系統管理員') policyRole = 'system_admin';
    else if (account.role === '科長') {
      if (orgId === 'cross_strait' || orgId === 'international') policyRole = orgId + '_chief';
    } else {
      policyRole = catalog.find(item => item.name === account.role && item.scope === orgId)?.id || '';
    }
    const assignment = catalog.find(item => item.id === policyRole);
    return { ...account, orgId: assignment?.scope || orgId, role: assignment?.name || account.role, policyRole };
  }

  function accountAssignment(account, catalog, pathFor) {
    if (typeof account.systemRole === 'string') return account;
    const original = migrateAccount(account, catalog);
    const assigned = catalog.find(item => item.id === original.policyRole);
    const path = pathFor(original.orgId);
    const affiliation = path?.at(-1)?.type === 'leaf' ? path.at(-2) : path?.at(-1);
    const systemRole = assigned?.type || '';
    const jobTitle = account.jobTitle ?? (
      systemRole === 'department_viewer' ? assigned.name :
      systemRole === 'section_viewer' ? '科長' :
      account.role === '股長' || account.id === 'wang.xm' ? '股長' : ''
    );
    return {
      ...original,
      orgId: affiliation?.id || original.orgId,
      jobTitle,
      systemRole,
      sectionId: systemRole === 'section_viewer' ? assigned.scope : '',
      officerScopes: systemRole === 'case_officer' ? [assigned.scope] : [],
    };
  }

  function migratePeriod(period, leafIds, source) {
    const scopes = new Set();
    const pending = new Set(period.pendingScopeIds || []);
    for (const id of period.scopeIds) {
      if (leafIds.has(id)) scopes.add(id);
      else if (!Array.isArray(period.pendingScopeIds) && source?.officerScopes?.includes('asia_01') &&
          legacyAsianScopes[source.id] === id && leafIds.has('asia_01')) scopes.add('asia_01');
      else pending.add(id);
    }
    return { ...period, scopeIds: [...scopes], pendingScopeIds: [...pending] };
  }

  App.organizationPolicy = { tree, upgradeTree, roles, systemRoles, accountAssignment, migratePeriod };
})(window);
