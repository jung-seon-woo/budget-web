import { useRef, useState } from "react";
import { api, parseAmount, won } from "../api";
import FormDialog from "../components/FormDialog";

export default function Settings({ meta, refresh, toast, onError }) {
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const close = () => setDialog(null);

  const addCat = (type) => setDialog({
    title: `${type} 카테고리 추가`, okText: "추가",
    fields: [{ key: "name", label: "이름", placeholder: "예: 반려동물" }],
    onSubmit: async (v) => {
      await api("/categories", { method: "POST", body: { name: v.name.trim(), type } });
      close(); refresh("카테고리를 추가했어요");
    },
  });
  const editCat = (c) => setDialog({
    title: "카테고리 이름 변경",
    fields: [{ key: "name", label: "이름", initial: c.name }],
    onSubmit: async (v) => {
      await api(`/categories/${c.id}`, { method: "PATCH", body: { name: v.name.trim() } });
      close(); refresh("이름을 바꿨어요");
    },
    onDelete: async () => {
      await api(`/categories/${c.id}`, { method: "DELETE" });
      close(); refresh("카테고리를 삭제했어요");
    },
  });
  const accFields = (a) => [
    { key: "name", label: "이름", initial: a?.name ?? "", placeholder: "예: 토스뱅크" },
    { key: "initial", label: "초기 잔액", type: "number", initial: a ? String(a.initial_balance) : "0" },
  ];
  const addAcc = () => setDialog({
    title: "결제수단 추가", okText: "추가", fields: accFields(),
    onSubmit: async (v) => {
      await api("/accounts", { method: "POST", body: { name: v.name.trim(), initial_balance: parseAmount(v.initial) } });
      close(); refresh("결제수단을 추가했어요");
    },
  });
  const editAcc = (a) => setDialog({
    title: "결제수단 수정", fields: accFields(a),
    onSubmit: async (v) => {
      await api(`/accounts/${a.id}`, { method: "PUT", body: { name: v.name.trim(), initial_balance: parseAmount(v.initial) } });
      close(); refresh("저장했어요");
    },
    onDelete: async () => {
      await api(`/accounts/${a.id}`, { method: "DELETE" });
      close(); refresh("결제수단을 삭제했어요");
    },
  });

  async function importCsv(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    setBusy(true);
    try {
      const r = await api("/import", { method: "POST", form });
      refresh(`${r.ok}건을 가져왔어요${r.error_count ? ` (실패 ${r.error_count}줄)` : ""}`);
      if (r.error_count) alert(`가져오지 못한 줄:\n${r.errors.join("\n")}`);
    } catch (err) { onError(err); }
    setBusy(false);
  }

  async function sample() {
    if (!confirm("지금 있는 거래·예산·고정 항목을 모두 지우고 1년치 샘플 데이터로 바꿀까요?\n되돌릴 수 없어요.")) return;
    setBusy(true);
    try {
      const r = await api("/sample", { method: "POST" });
      refresh(`샘플 ${r.added.toLocaleString()}건을 넣었어요`);
    } catch (err) { onError(err); }
    setBusy(false);
  }

  return (
    <div className="settings-grid">
      {["지출", "수입"].map((type) => (
        <div className="card" key={type}>
          <div className="card-head"><h2>{type} 카테고리</h2><span className="muted">눌러서 이름 변경/삭제</span></div>
          <div className="pill-list">
            {meta.categories.filter((c) => c.type === type).map((c) => (
              <button key={c.id} className="chip" onClick={() => editCat(c)}>{c.name}</button>
            ))}
            <button className="chip" style={{ background: "var(--blue-light)", color: "var(--blue)" }} onClick={() => addCat(type)}>+ 추가</button>
          </div>
        </div>
      ))}

      <div className="card">
        <div className="card-head"><h2>결제수단</h2><button className="btn btn-blue btn-sm" onClick={addAcc}>+ 추가</button></div>
        <table className="table">
          <thead><tr><th>이름</th><th>초기 잔액</th><th>현재 잔액</th></tr></thead>
          <tbody>
            {meta.accounts.map((a) => (
              <tr key={a.id} onClick={() => editAcc(a)} style={{ cursor: "pointer" }}>
                <td><b>{a.name}</b></td><td>{won(a.initial_balance)}</td>
                <td className={a.balance < 0 ? "red" : ""}><b>{won(a.balance)}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h2>데이터</h2>
        <div className="notice">이 가계부는 로그인 없이 공개되어 있어요. 주소를 아는 사람은 누구나 내용을 보고 바꿀 수 있으니 실제 개인 정보는 넣지 마세요.</div>
        <div className="pill-list">
          <a className="btn btn-gray" href="/api/export.csv" download>전체 CSV 내보내기</a>
          <button className="btn btn-gray" disabled={busy} onClick={() => fileRef.current.click()}>CSV 가져오기</button>
          <button className="btn btn-danger" disabled={busy} onClick={sample}>샘플 데이터로 초기화</button>
          <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={importCsv} />
        </div>
        <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>
          CSV 형식: 날짜, 구분, 금액, 카테고리, 결제수단, 메모 (내보낸 파일과 같은 형식). 엑셀에서 바로 열 수 있어요.
        </p>
      </div>
      {dialog && <FormDialog {...dialog} onClose={close} />}
      {busy && <div className="toast">처리 중…</div>}
    </div>
  );
}
