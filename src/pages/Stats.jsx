import { useEffect, useState } from "react";
import { api, won } from "../api";
import { Donut, TrendBars } from "../components/charts";
import { Seg } from "../components/ui";

export default function Stats({ month, version, onError }) {
  const [type, setType] = useState("지출");
  const [d, setD] = useState(null);

  useEffect(() => {
    let alive = true;
    api(`/stats?month=${month}&type=${type}`).then((x) => alive && setD(x)).catch(onError);
    return () => { alive = false; };
  }, [month, type, version, onError]);

  if (!d) return <div className="loading">불러오는 중…</div>;

  return (
    <>
      <div className="stats" style={{ marginTop: 0 }}>
        <div className="card stat"><div className="name">수입</div><div className="val blue">{won(d.summary.income)}</div></div>
        <div className="card stat"><div className="name">지출</div><div className="val">{won(d.summary.expense)}</div></div>
        <div className="card stat"><div className="name">남은 돈</div>
          <div className={`val ${d.summary.net < 0 ? "red" : ""}`}>{won(d.summary.net, true)}</div></div>
        <div className="card stat"><div className="name">저축률</div>
          <div className={`val ${d.summary.net < 0 ? "red" : ""}`}>
            {!d.summary.income ? "-" : d.summary.net < 0 ? "적자" : `${Math.round((d.summary.net / d.summary.income) * 100)}%`}
          </div></div>
      </div>
      <div className="stats-grid">
        <div className="card">
          <div className="card-head">
            <h2>카테고리별 {type}</h2>
            <div style={{ width: 140 }}><Seg value={type} options={["지출", "수입"]} onChange={setType} /></div>
          </div>
          <Donut data={d.category_totals} />
        </div>
        <div className="card">
          <h2>최근 6개월</h2>
          <TrendBars trend={d.trend} current={month} />
        </div>
      </div>
    </>
  );
}
