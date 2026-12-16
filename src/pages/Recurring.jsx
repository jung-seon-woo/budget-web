import { useEffect, useState } from "react";
import { api, parseAmount, won } from "../api";
import FormDialog from "../components/FormDialog";
import { Avatar, Empty } from "../components/ui";

export default function Recurring({ version, meta, catColor, refresh, toast, onError }) {
  const [rows, setRows] = useState(null);
  const [dialog, setDialog] = useState(false);

  useEffect(() => {
    let alive = true;
    api("/recurring").then((x) => alive && setRows(x)).catch(onError);
    return () => { alive = false; };
  }, [version, onError]);

  if (!rows) return <div className="loading">불러오는 중…</div>;

  const expense = rows.filter((r) => r.type === "지출").reduce((a, r) => a + r.amount, 0);
  const income = rows.filter((r) => r.type === "수입").reduce((a, r) => a + r.amount, 0);

  const remove = async (r) => {
    if (!confirm(`'${r.memo || r.category}' 고정 항목을 삭제할까요?\n이미 등록된 내역은 그대로 남아요.`)) return;
    try {
      await api(`/recurring/${r.id}`, { method: "DELETE" });
      refresh("삭제했어요");
    } catch (e) { onError(e); }
  };

  const runNow = async () => {
    try {
      const r = await api("/recurring/apply", { method: "POST" });
      r.added ? refresh(`${r.added}건을 이번 달 내역에 등록했어요`) : toast("새로 등록할 항목이 없어요");
    } catch (e) { onError(e); }
  };

  const catOptions = meta.categories.map((c) => ({ value: c.id, label: `${c.type} · ${c.name}` }));

  return (
    <>
      <div className="card hero">
        <div className="sub">매달 나가는 돈</div>
        <div className="amount">{won(expense)}</div>
        <div className="cmp muted">매달 들어오는 돈 {won(income)} · 날짜가 되면 내역에 자동으로 등록돼요</div>
      </div>
      <div className="card" style={{ marginTop: 14 }}>
        <div className="card-head">
          <h2>고정 지출·수입</h2>
          <div style={{ display: "flex", gap: 6 }}>
            <button className="btn btn-gray btn-sm" onClick={runNow}>지금 등록하기</button>
            <button className="btn btn-blue btn-sm" onClick={() => setDialog(true)}>+ 추가</button>
          </div>
        </div>
        {rows.length === 0 && <Empty title="등록된 고정 항목이 없어요">월세, 구독료, 월급처럼 매달 반복되는 항목을 추가해 보세요</Empty>}
        {rows.map((r) => (
          <div key={r.id} className="tx-row">
            <Avatar text={r.category} color={catColor(r.category_id)} />
            <div className="tx-mid">
              <div className="tx-title">{r.memo || r.category}</div>
              <div className="tx-sub">매달 {r.day}일 · {r.category} · {r.account}</div>
            </div>
            <div className={`tx-amt ${r.type === "수입" ? "blue" : ""}`}>{r.type === "수입" ? "+" : "-"}{won(r.amount)}</div>
            <button className="btn btn-ghost btn-sm" onClick={() => remove(r)}>삭제</button>
          </div>
        ))}
      </div>
      {dialog && (
        <FormDialog title="고정 항목 추가" okText="추가" onClose={() => setDialog(false)}
          fields={[
            { key: "memo", label: "이름", placeholder: "예: 월세, 넷플릭스" },
            { key: "amount", label: "금액", type: "number", placeholder: "예: 13,500" },
            { key: "day", label: "매달 며칠", type: "number", initial: "1" },
            { key: "category_id", label: "카테고리", type: "select", options: catOptions },
            { key: "account_id", label: "결제수단", type: "select", options: meta.accounts.map((a) => ({ value: a.id, label: a.name })) },
          ]}
          onSubmit={async (v) => {
            const amount = parseAmount(v.amount);
            const day = Number(v.day);
            if (!amount) throw new Error("금액을 입력해 주세요.");
            if (!(day >= 1 && day <= 31)) throw new Error("날짜는 1~31 사이로 입력해 주세요.");
            const cat = meta.categories.find((c) => c.id === Number(v.category_id));
            await api("/recurring", {
              method: "POST",
              body: { day, type: cat.type, amount, category_id: cat.id, account_id: Number(v.account_id), memo: v.memo },
            });
            setDialog(false);
            refresh("고정 항목을 추가했어요");
          }}
        />
      )}
    </>
  );
}
