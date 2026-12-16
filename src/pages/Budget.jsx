import { useEffect, useState } from "react";
import { api, parseAmount, shiftMonth, won } from "../api";
import FormDialog from "../components/FormDialog";
import { Empty } from "../components/ui";

const rateColor = (rate) => (rate > 1 ? "var(--red)" : rate >= 0.8 ? "var(--orange)" : "var(--blue)");

export default function Budget({ month, version, meta, refresh, toast, onError }) {
  const [rows, setRows] = useState(null);
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    let alive = true;
    api(`/budgets?month=${month}`).then((x) => alive && setRows(x)).catch(onError);
    return () => { alive = false; };
  }, [month, version, onError]);

  if (!rows) return <div className="loading">불러오는 중…</div>;

  const limit = rows.reduce((a, b) => a + b.limit_amount, 0);
  const spent = rows.reduce((a, b) => a + b.spent, 0);
  const expenseCats = meta.categories.filter((c) => c.type === "지출");

  const save = async (v) => {
    const amount = parseAmount(v.limit);
    if (!amount) throw new Error("예산 금액을 입력해 주세요.");
    await api("/budgets", { method: "PUT", body: { category_id: Number(v.category_id), month, limit_amount: amount } });
    setDialog(null);
    refresh("예산을 저장했어요");
  };

  const openAdd = () => setDialog({
    title: "예산 추가",
    fields: [
      { key: "category_id", label: "카테고리", type: "select", options: expenseCats.map((c) => ({ value: c.id, label: c.name })) },
      { key: "limit", label: "한 달 예산", type: "number", placeholder: "예: 300,000" },
    ],
    onSubmit: save,
  });

  const openEdit = (b) => setDialog({
    title: `${b.name} 예산`,
    fields: [
      { key: "category_id", label: "카테고리", type: "select", options: [{ value: b.category_id, label: b.name }], initial: b.category_id },
      { key: "limit", label: "한 달 예산", type: "number", initial: b.limit_amount.toLocaleString("ko-KR") },
    ],
    onSubmit: save,
    onDelete: async () => {
      await api(`/budgets/${b.id}`, { method: "DELETE" });
      setDialog(null);
      refresh("예산을 삭제했어요");
    },
  });

  const copyPrev = async () => {
    try {
      const r = await api("/budgets/copy", { method: "POST", body: { from_month: shiftMonth(month, -1), to_month: month } });
      r.copied ? refresh(`지난달 예산 ${r.copied}개를 가져왔어요`) : toast("가져올 예산이 없어요");
    } catch (e) { onError(e); }
  };

  return (
    <>
      <div className="card hero">
        {limit ? (
          <>
            <div className="sub">{Number(month.slice(5))}월 예산 {won(limit)} 중</div>
            <div className="amount" style={{ color: spent > limit ? "var(--red)" : undefined }}>
              {spent > limit ? `${won(spent - limit)} 초과` : `${won(limit - spent)} 남았어요`}
            </div>
            <div className="bar" style={{ height: 12, marginTop: 10 }}>
              <div style={{ width: `${Math.min(100, (spent / limit) * 100)}%`, background: rateColor(spent / limit) }} />
            </div>
          </>
        ) : (
          <>
            <div className="amount" style={{ fontSize: 26 }}>아직 예산이 없어요</div>
            <div className="muted">'+ 예산 추가'로 카테고리별 한 달 예산을 정해 보세요</div>
          </>
        )}
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <div className="card-head">
          <h2>카테고리별 예산</h2>
          <div style={{ display: "flex", gap: 6 }}>
            <button className="btn btn-gray btn-sm" onClick={copyPrev}>지난달 예산 가져오기</button>
            <button className="btn btn-blue btn-sm" onClick={openAdd}>+ 예산 추가</button>
          </div>
        </div>
        {rows.length === 0 && <Empty title="설정된 예산이 없어요" />}
        {rows.map((b) => {
          const rate = b.spent / b.limit_amount;
          return (
            <div key={b.id} className="budget-row" onClick={() => openEdit(b)} role="button" tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && openEdit(b)}>
              <div className="top">
                <b>{b.name}</b>
                <span>
                  <b style={{ color: rate > 1 ? "var(--red)" : undefined }}>{won(b.spent)}</b>
                  <span className="muted"> / {won(b.limit_amount)} · {Math.round(rate * 100)}%{rate > 1 ? " ⚠ 초과" : ""}</span>
                </span>
              </div>
              <div className="bar"><div style={{ width: `${Math.min(100, rate * 100)}%`, background: rateColor(rate) }} /></div>
            </div>
          );
        })}
      </div>
      {dialog && <FormDialog {...dialog} onClose={() => setDialog(null)} />}
    </>
  );
}
