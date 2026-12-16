(function (global) {
  "use strict";

  const App = global.JudicialApp;
  const dateFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Taipei" });

  function today() {
    return dateFormat.format(new Date());
  }

  function status(period, source, proxy, date = today()) {
    if (date > period.end) return "已到期";
    if (source?.status !== "啟用" || proxy?.status !== "啟用") return "暫停";
    if ((proxy.systemRole ?? proxy.policyRole) === "system_admin") return "暫停";
    if (period.pendingScopeIds?.length && !period.scopeIds.length) return "權限待確認";
    return date < period.start ? "尚未生效" : "生效中";
  }

  function approvedScope(period, source, ownScope) {
    return ownScope(source).filter(id => period.scopeIds.includes(id));
  }

  function effectiveScope(account, accounts, periods, ownScope, date = today()) {
    const own = ownScope(account);
    const delegated = new Set();
    for (const period of periods) {
      if (!period.proxyIds.includes(account.id)) continue;
      const source = accounts.find(candidate => candidate.id === period.sourceId);
      if (status(period, source, account, date) !== "生效中") continue;
      for (const id of approvedScope(period, source, ownScope)) {
        delegated.add(id);
      }
    }
    return { own, delegated: [...delegated], total: [...new Set([...own, ...delegated])] };
  }

  App.accountDelegation = { today, status, approvedScope, effectiveScope };
})(window);
