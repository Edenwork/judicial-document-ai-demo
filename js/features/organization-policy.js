(function (global) {
  'use strict';

  const App = global.JudicialApp;
  function node(id, name, type, children = [], demoOnly = false) {
    return { id, name, type, children, demoOnly, enabled: true };
  }
  const leaf = (id, name, demoOnly = false) => node(id, name, 'leaf', [], demoOnly);
  const tree = node('department', '國兩司', 'department', [
    node('cross_strait', '兩岸科', 'section', [leaf('cross_strait_01', '兩岸科承辦角色（示意）', true)]),
    node('international', '國際科', 'section', [
      node('asia', '亞洲股', 'division', [leaf('asia_01', '亞一（示意）', true)]),
      node('europe', '歐洲股', 'division', [leaf('europe_01', '歐一（示意）', true)]),
      node('america', '美洲股', 'division', [
        leaf('america_01', '美一'), leaf('america_02', '美二'), leaf('america_03', '美三'),
      ]),
      node('oceania', '大洋洲股', 'division', [leaf('oceania_01', '大洋洲股承辦角色（示意）', true)]),
      node('africa', '非洲股', 'division', [leaf('africa_01', '非洲股承辦角色（示意）', true)]),
    ]),
  ]);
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

  App.organizationPolicy = { tree, roles, systemRoles, accountAssignment, migratePeriod };
})(window);
