import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, makeCatColor, monthLabel, shiftMonth, thisMonth } from "./api";
import TxDialog from "./components/TxDialog";
import Budget from "./pages/Budget";
import Home from "./pages/Home";
import Recurring from "./pages/Recurring";
import Settings from "./pages/Settings";
import Stats from "./pages/Stats";
import Transactions from "./pages/Transactions";

const PAGES = [
  ["홈", "🏠"], ["내역", "📋"], ["통계", "📊"], ["예산", "🎯"], ["고정", "🔁"], ["설정", "⚙️"],
];
const MONTHLESS = new Set(["고정", "설정"]);

export default function App() {
  const [page, setPage] = useState(() => decodeURIComponent(location.hash.slice(1)) || "홈");
  const [month, setMonth] = useState(thisMonth());
  const [meta, setMeta] = useState(null);
  const [version, setVersion] = useState(0); // 데이터가 바뀌면 +1 → 각 화면이 다시 불러옴
  const [toastMsg, setToastMsg] = useState(null);
  const [txDialog, setTxDialog] = useState(null); // { tx } 또는 { tx: null }
  const [fatal, setFatal] = useState(null);
  const searchRef = useRef(null);
  const toastTimer = useRef(null);

  const toast = useCallback((text) => {
    setToastMsg(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 2600);
  }, []);
  const onError = useCallback((e) => toast(`⚠ ${e.message}`), [toast]);

  const loadMeta = useCallback(() => api("/meta").then((m) => {
    setMeta(m);
    return m;
  }), []);

  useEffect(() => {
    loadMeta()
      .then((m) => m.applied_recurring && toast(`고정 항목 ${m.applied_recurring}건을 이번 달 내역에 등록했어요`))
      .catch((e) => setFatal(e.message));
  }, [loadMeta, toast]);

  const refresh = useCallback((msg) => {
    setVersion((v) => v + 1);
    loadMeta().catch(onError);
    if (msg) toast(msg);
  }, [loadMeta, onError, toast]);

  const go = (p) => {
    setPage(p);
    history.replaceState(null, "", `#${p}`);
    window.scrollTo(0, 0);
  };

  // 단축키: Ctrl+N 추가, Ctrl+F 검색
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || txDialog) return;
      if (e.key === "n" || e.key === "N") { e.preventDefault(); setTxDialog({ tx: null }); }
      if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        go("내역");
        setTimeout(() => searchRef.current?.focus(), 50);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [txDialog]);

  const catColor = useMemo(() => makeCatColor(meta?.categories ?? []), [meta]);

  if (fatal) {
    return (
      <div className="loading">
        <b>서버에 연결하지 못했어요</b><br />{fatal}<br /><br />
        <button className="btn btn-blue" onClick={() => location.reload()}>다시 시도</button>
      </div>
    );
  }
  if (!meta) return <div className="loading">불러오는 중…</div>;

  const props = { month, version, meta, catColor, refresh, toast, onError, go, searchRef,
    onEdit: (tx) => setTxDialog({ tx }) };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="logo">💰 가계부</div>
        <button className="btn btn-blue add-main" onClick={() => setTxDialog({ tx: null })}>+ 내역 추가</button>
        {PAGES.map(([name, ico]) => (
          <button key={name} className={`nav-btn ${page === name ? "active" : ""}`} onClick={() => go(name)}>
            <span aria-hidden="true">{ico}</span>{name}
          </button>
        ))}
        <div className="spacer" />
        <div className="muted" style={{ fontSize: 12, padding: "0 12px" }}>Ctrl+N 추가 · Ctrl+F 검색</div>
      </aside>

      <main>
        <div className="topbar">
          <h1>{page}</h1>
          {!MONTHLESS.has(page) && (
            <div className="month-switch">
              <button className="btn-icon" aria-label="이전 달" onClick={() => setMonth(shiftMonth(month, -1))}>‹</button>
              <span className="label">{monthLabel(month)}</span>
              <button className="btn-icon" aria-label="다음 달" onClick={() => setMonth(shiftMonth(month, 1))}>›</button>
              {month !== thisMonth() && (
                <button className="btn btn-gray btn-sm" onClick={() => setMonth(thisMonth())}>이번 달</button>
              )}
            </div>
          )}
        </div>
        {page === "홈" && <Home {...props} />}
        {page === "내역" && <Transactions {...props} />}
        {page === "통계" && <Stats {...props} />}
        {page === "예산" && <Budget {...props} />}
        {page === "고정" && <Recurring {...props} />}
        {page === "설정" && <Settings {...props} />}
      </main>

      <nav className="bottom-nav">
        {PAGES.map(([name, ico]) => (
          <button key={name} className={page === name ? "active" : ""} onClick={() => go(name)}>
            <span className="ico" aria-hidden="true">{ico}</span>{name}
          </button>
        ))}
      </nav>
      <button className="fab" aria-label="내역 추가" onClick={() => setTxDialog({ tx: null })}>+</button>

      {txDialog && (
        <TxDialog meta={meta} tx={txDialog.tx} onClose={() => setTxDialog(null)}
          onSaved={(msg, warning) => { setTxDialog(null); refresh(warning ? `${msg} · ⚠ ${warning}` : msg); }} />
      )}
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
    </div>
  );
}
