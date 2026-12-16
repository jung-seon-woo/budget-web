import { useEffect, useState } from "react";
import { api, won } from "../api";
import { Avatar, TxRow } from "../components/ui";

export default function Home({ month, version, catColor, onEdit, go, onError }) {
  const [d, setD] = useState(null);

  useEffect(() => {
    let alive = true;
    api(`/dashboard?month=${month}`).then((x) => alive && setD(x)).catch(onError);
    return () => { alive = false; };
  }, [month, version, onError]);

  if (!d) return <div className="loading">불러오는 중…</div>;

  const s = d.summary;
  const diff = s.expense - d.prev_expense;
  const cmp = d.prev_expense === 0
    ? <span className="muted">지난달 기록이 없어요</span>
    : diff > 0
      ? <span className="red">{d.compare_label} {won(diff)} 더 썼어요</span>
      : <span className="blue">{d.compare_label} {won(-diff)} 덜 썼어요</span>;
  const left = d.budget_limit - d.budget_spent;
  const total = d.category_totals.reduce((a, r) => a + r.total, 0) || 1;

  return (
    <>
      <div className="card hero">
        <div className="sub">{Number(month.slice(5))}월에 쓴 돈</div>
        <div className="amount">{won(s.expense)}</div>
        <div className="cmp">{cmp}</div>
      </div>

      <div className="stats">
        <Stat name="수입" value={won(s.income)} cls="blue" />
        <Stat name="지출" value={won(s.expense)} />
        <Stat name="남은 예산" value={d.budget_limit ? won(left) : "예산 없음"}
          cls={!d.budget_limit ? "muted" : left < 0 ? "red" : ""} />
        <Stat name="총 자산" value={won(d.assets)} />
      </div>

      <div className="home-grid">
        <div className="card">
          <div className="card-head">
            <h2>최근 내역</h2>
            <button className="btn btn-ghost btn-sm" onClick={() => go("내역")}>전체 보기 ›</button>
          </div>
          {d.recent.length === 0 && <div className="empty">이번 달 내역이 없어요</div>}
          {d.recent.map((r) => <TxRow key={r.id} r={r} catColor={catColor} onClick={onEdit} showDate />)}
        </div>

        <div className="card">
          <h2>어디에 많이 썼을까?</h2>
          {d.category_totals.length === 0 && <div className="empty">지출 내역이 없어요</div>}
          {d.category_totals.slice(0, 6).map((r) => (
            <div className="cat-line" key={r.id}>
              <Avatar text={r.name} color={catColor(r.id)} size={34} />
              <div className="right">
                <div className="top">
                  <b>{r.name}</b>
                  <span className="muted">{Math.round((r.total / total) * 100)}%</span>
                  <span className="amt">{won(r.total)}</span>
                </div>
                <div className="bar"><div style={{ width: `${(r.total / total) * 100}%`, background: catColor(r.id) }} /></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function Stat({ name, value, cls = "" }) {
  return (
    <div className="card stat">
      <div className="name">{name}</div>
      <div className={`val ${cls}`}>{value}</div>
    </div>
  );
}
