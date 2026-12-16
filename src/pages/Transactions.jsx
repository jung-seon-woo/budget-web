import { useEffect, useMemo, useState } from "react";
import { api, koreanDay, monthEnd, qs, won } from "../api";
import { Empty, Seg, TxRow } from "../components/ui";

const PAGE = 80;
const PERIODS = ["이번 달", "3개월", "올해", "전체"];

export default function Transactions({ month, version, meta, catColor, onEdit, onError, searchRef }) {
  const [period, setPeriod] = useState("이번 달");
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [type, setType] = useState("");
  const [accountId, setAccountId] = useState("");
  const [cats, setCats] = useState([]);
  const [minAmt, setMinAmt] = useState("");
  const [maxAmt, setMaxAmt] = useState("");
  const [data, setData] = useState(null);
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 250);
    return () => clearTimeout(t);
  }, [q]);

  const range = useMemo(() => {
    const end = monthEnd(month);
    if (period === "이번 달") return { start: `${month}-01`, end };
    if (period === "3개월") {
      const [y, m] = month.split("-").map(Number);
      const k = y * 12 + m - 1 - 2;
      return { start: `${Math.floor(k / 12)}-${String((k % 12) + 1).padStart(2, "0")}-01`, end };
    }
    if (period === "올해") return { start: `${month.slice(0, 4)}-01-01`, end: `${month.slice(0, 4)}-12-31` };
    return {};
  }, [period, month]);

  const params = {
    ...range, q: debouncedQ, type, account_id: accountId, category_ids: cats.join(","),
    min_amount: minAmt.replace(/\D/g, ""), max_amount: maxAmt.replace(/\D/g, ""),
  };
  const key = JSON.stringify(params);

  useEffect(() => { setLimit(PAGE); }, [key]);

  useEffect(() => {
    let alive = true;
    api(`/transactions${qs({ ...JSON.parse(key), limit })}`).then((x) => alive && setData(x)).catch(onError);
    return () => { alive = false; };
  }, [key, limit, version, onError]);

  const visibleCats = meta.categories.filter((c) => !type || c.type === type);
  const toggleCat = (id) => setCats(cats.includes(id) ? cats.filter((x) => x !== id) : [...cats, id]);
  const reset = () => {
    setPeriod("이번 달"); setQ(""); setType(""); setAccountId(""); setCats([]); setMinAmt(""); setMaxAmt("");
  };

  // 날짜별로 묶기
  const groups = [];
  for (const r of data?.rows ?? []) {
    const last = groups[groups.length - 1];
    if (last?.date === r.date) last.rows.push(r);
    else groups.push({ date: r.date, rows: [r] });
  }

  return (
    <>
      <div className="card filters">
        <div className="row">
          <input ref={searchRef} className="input" placeholder="🔍 메모, 카테고리, 금액, 날짜 검색 (예: 커피 카드)"
            value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: 3 }} aria-label="검색" />
        </div>
        <div className="row">
          <div style={{ flex: 2, minWidth: 260 }}><Seg value={period} options={PERIODS} onChange={setPeriod} /></div>
          <select className="select" value={type} onChange={(e) => { setType(e.target.value); setCats([]); }} aria-label="구분">
            <option value="">수입+지출</option><option value="지출">지출만</option><option value="수입">수입만</option>
          </select>
          <select className="select" value={accountId} onChange={(e) => setAccountId(e.target.value)} aria-label="결제수단">
            <option value="">모든 결제수단</option>
            {meta.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <input className="input" placeholder="최소 금액" inputMode="numeric" value={minAmt}
            onChange={(e) => setMinAmt(e.target.value)} aria-label="최소 금액" />
          <input className="input" placeholder="최대 금액" inputMode="numeric" value={maxAmt}
            onChange={(e) => setMaxAmt(e.target.value)} aria-label="최대 금액" />
          <button className="btn btn-ghost" onClick={reset}>↺ 초기화</button>
        </div>
        <div className="chips">
          {visibleCats.map((c) => (
            <button key={c.id} className={`chip ${cats.includes(c.id) ? "on" : ""}`}
              aria-pressed={cats.includes(c.id)} onClick={() => toggleCat(c.id)}>{c.name}</button>
          ))}
        </div>
        {data && (
          <div className="sumrow">
            <span><b>{data.count.toLocaleString()}</b>건</span>
            <span>수입 <b className="blue">{won(data.income)}</b></span>
            <span>지출 <b>{won(data.expense)}</b></span>
            <span style={{ flex: 1 }} />
            <a className="btn btn-ghost btn-sm" href={`/api/export.csv${qs(params)}`} download>CSV로 내보내기</a>
          </div>
        )}
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        {!data && <div className="loading">불러오는 중…</div>}
        {data && data.rows.length === 0 && (
          <Empty title="검색 결과가 없어요">기간을 '전체'로 바꾸거나 다른 검색어를 넣어 보세요</Empty>
        )}
        {groups.map((g) => {
          const inc = g.rows.filter((r) => r.type === "수입").reduce((a, r) => a + r.amount, 0);
          const exp = g.rows.filter((r) => r.type === "지출").reduce((a, r) => a + r.amount, 0);
          return (
            <div key={g.date}>
              <div className="day-head">
                <span>{koreanDay(g.date)}</span>
                <span>{[inc && `+${won(inc)}`, exp && `-${won(exp)}`].filter(Boolean).join("   ")}</span>
              </div>
              {g.rows.map((r) => <TxRow key={r.id} r={r} catColor={catColor} onClick={onEdit} />)}
            </div>
          );
        })}
        {data && data.rows.length < data.count && (
          <div style={{ textAlign: "center", paddingTop: 12 }}>
            <button className="btn btn-gray" onClick={() => setLimit(limit + PAGE)}>
              더 보기 ({data.rows.length} / {data.count})
            </button>
          </div>
        )}
      </div>
    </>
  );
}
