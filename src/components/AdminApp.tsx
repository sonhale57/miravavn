"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type Tab = "identity" | "posts" | "media" | "leads" | "faqs" | "knowledge";
type RecordRow = Record<string, string | number | boolean | null>;

const tabs: Array<{ key: Tab; label: string; icon: string }> = [
  { key: "identity", label: "Site identity", icon: "fa-id-card" },
  { key: "posts", label: "Bài viết", icon: "fa-newspaper" },
  { key: "media", label: "Hình ảnh", icon: "fa-images" },
  { key: "leads", label: "Form đã gửi", icon: "fa-inbox" },
  { key: "faqs", label: "FAQ", icon: "fa-circle-question" },
  { key: "knowledge", label: "Dữ liệu AI", icon: "fa-brain" },
];

async function requestJson(path: string, init?: RequestInit) {
  const response = await fetch(path, init);
  const result = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new Error(result.error || `Request failed (${response.status}).`);
  return result;
}

function records(result: unknown): RecordRow[] {
  return Array.isArray(result) ? result as RecordRow[] : [];
}

export default function AdminApp() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<Tab>("identity");
  const [rows, setRows] = useState<RecordRow[]>([]);
  const [editing, setEditing] = useState<RecordRow | null>(null);
  const [identity, setIdentity] = useState({ name: "MIRAVA", tagline: "Enterprise & Bidding Hub", hotline: "1900 6888", email: "" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const loadTab = useCallback(async (selected: Tab) => {
    setError("");
    try {
      const result = await requestJson(`/api/admin/${selected}`);
      if (selected === "identity") {
        setIdentity((current) => ({ ...current, ...(result as typeof current) }));
        setRows([]);
      } else {
        setRows(records(result));
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không tải được dữ liệu.");
    }
  }, []);

  useEffect(() => {
    requestJson("/api/admin/identity")
      .then((result) => {
        setAuthenticated(true);
        setIdentity((current) => ({ ...current, ...(result as typeof current) }));
      })
      .catch(() => setAuthenticated(false))
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    if (authenticated) void loadTab(tab);
  }, [authenticated, tab, loadTab]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await requestJson("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      setAuthenticated(true);
      setNotice("Đăng nhập thành công.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Đăng nhập thất bại.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await requestJson("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setRows([]);
  }

  async function saveIdentity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await requestJson("/api/admin/identity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(identity),
      });
      setIdentity(result as typeof identity);
      setNotice("Đã lưu site identity.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không lưu được cài đặt.");
    } finally {
      setBusy(false);
    }
  }

  async function createRecord(event: FormEvent<HTMLFormElement>, resource: "posts" | "faqs" | "knowledge") {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const formElement = event.currentTarget;
    const payload: Record<string, unknown> = Object.fromEntries(form.entries());
    if ("sort_order" in payload) payload.sort_order = Number(payload.sort_order);
    if (resource === "faqs") payload.published = form.get("published") === "on";
    try {
      await requestJson(`/api/admin/${resource}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      formElement.reset();
      setNotice("Đã tạo nội dung mới.");
      await loadTab(resource);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không lưu được nội dung.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadMedia(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    if (!form.get("file")) return;
    setBusy(true);
    setError("");
    try {
      await requestJson("/api/admin/media/upload", { method: "POST", body: form });
      formElement.reset();
      setNotice("Đã tải ảnh lên thư viện.");
      await loadTab("media");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Tải ảnh thất bại.");
    } finally {
      setBusy(false);
    }
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>, resource: "posts" | "faqs" | "knowledge") {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload: Record<string, unknown> = {
      ...Object.fromEntries(form.entries()),
      id: editing?.id,
    };
    if (resource === "faqs") {
      payload.published = form.get("published") === "on";
      payload.sort_order = Number(form.get("sort_order"));
    }
    setBusy(true);
    setError("");
    try {
      await requestJson(`/api/admin/${resource}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      setEditing(null);
      setNotice("Đã cập nhật nội dung.");
      await loadTab(resource);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Cập nhật thất bại.");
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(resource: "leads" | "posts" | "faqs", id: number, patch: Record<string, string | boolean>) {
    setError("");
    try {
      await requestJson(`/api/admin/${resource}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      await loadTab(resource);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Cập nhật thất bại.");
    }
  }

  async function deleteRecord(resource: Tab, id: number) {
    if (!window.confirm("Bạn có chắc muốn xóa mục này?")) return;
    setError("");
    try {
      await requestJson(`/api/admin/${resource}?id=${id}`, { method: "DELETE" });
      setNotice("Đã xóa mục.");
      await loadTab(resource);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Xóa thất bại.");
    }
  }

  if (checking) return <div className="flex min-h-screen items-center justify-center bg-slate-100 text-sm text-slate-500">Đang kiểm tra phiên đăng nhập...</div>;
  if (!authenticated) return <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-8">
    <form onSubmit={login} className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-7 shadow-lg">
      <a href="/" className="mb-6 inline-flex items-center gap-2 text-lg font-extrabold tracking-wider text-slate-900"><span className="flex h-9 w-9 items-center justify-center rounded-md bg-mirava-600 text-white">M</span>MIRAVA</a>
      <h1 className="text-xl font-bold text-slate-900">Quản trị website</h1>
      <p className="mb-5 mt-1 text-sm text-slate-500">Đăng nhập bằng thông tin quản trị được cấu hình trên máy chủ.</p>
      <label className="mb-3 block text-sm font-medium">Email<input required name="email" type="email" autoComplete="username" className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2.5 outline-none focus:border-mirava-600" /></label>
      <label className="mb-4 block text-sm font-medium">Mật khẩu<input required name="password" type="password" autoComplete="current-password" className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2.5 outline-none focus:border-mirava-600" /></label>
      {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="w-full rounded-md bg-mirava-600 py-2.5 font-semibold text-white hover:bg-mirava-700 disabled:opacity-60">{busy ? "Đang đăng nhập..." : "Đăng nhập"}</button>
      <a href="/" className="mt-4 block text-center text-sm text-slate-500 hover:text-mirava-600">← Quay lại website</a>
    </form>
  </main>;

  return <main className="min-h-screen bg-slate-100">
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-md bg-mirava-600 text-xl font-extrabold text-white">M</span><div><h1 className="font-bold text-slate-900">MIRAVA Admin</h1><p className="text-xs text-slate-500">Quản lý nội dung website</p></div></div>
        <div className="flex items-center gap-3"><a href="/" target="_blank" rel="noreferrer" className="hidden text-sm font-medium text-slate-600 hover:text-mirava-600 sm:inline">Mở website ↗</a><button onClick={() => void logout()} className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Đăng xuất</button></div>
      </div>
    </header>
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-5 flex gap-2 overflow-x-auto pb-2">
        {tabs.map((item) => <button key={item.key} onClick={() => { setTab(item.key); setNotice(""); }} className={`flex shrink-0 items-center gap-2 rounded-md px-3 py-2.5 text-sm font-semibold transition-colors ${tab === item.key ? "bg-mirava-600 text-white shadow-sm" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}><i className={`fa-solid ${item.icon}`} />{item.label}</button>)}
      </div>
      {error && <div role="alert" className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}
      {notice && <div role="status" className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

      {tab === "identity" && <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-1 text-lg font-bold text-slate-900">Site identity</h2><p className="mb-5 text-sm text-slate-500">Thông tin thương hiệu, hotline và email hiển thị trên trang.</p>
        <form onSubmit={saveIdentity} className="grid max-w-2xl gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Tên website<input required maxLength={100} value={identity.name} onChange={(event) => setIdentity({ ...identity, name: event.target.value })} className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2.5" /></label>
          <label className="text-sm font-medium">Tagline<input required maxLength={160} value={identity.tagline} onChange={(event) => setIdentity({ ...identity, tagline: event.target.value })} className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2.5" /></label>
          <label className="text-sm font-medium">Hotline<input required maxLength={40} value={identity.hotline} onChange={(event) => setIdentity({ ...identity, hotline: event.target.value })} className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2.5" /></label>
          <label className="text-sm font-medium">Email<input type="email" maxLength={254} value={identity.email || ""} onChange={(event) => setIdentity({ ...identity, email: event.target.value })} className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2.5" /></label>
          <div className="sm:col-span-2"><button disabled={busy} className="rounded-md bg-mirava-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-mirava-700 disabled:opacity-60">Lưu thông tin</button></div>
        </form>
      </section>}

      {tab === "posts" && <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(350px,0.8fr)]">
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-5"><h2 className="font-bold text-slate-900">Bài viết ({rows.length})</h2></div>
          <div className="overflow-x-auto"><table className="admin-table w-full min-w-[700px] text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th>Tiêu đề</th><th>Ngôn ngữ</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{rows.map((row) => <tr key={String(row.id)}><td><strong className="text-slate-800">{row.title}</strong><div className="mt-1 text-xs text-slate-500">/{row.slug}</div></td><td>{String(row.language).toUpperCase()}</td><td><span className={`rounded-full px-2 py-1 text-xs ${row.status === "published" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{row.status === "published" ? "Đã đăng" : "Bản nháp"}</span></td><td><div className="flex gap-2"><button onClick={() => setEditing(row)} className="text-xs font-semibold text-slate-600 hover:underline">Sửa</button><button onClick={() => void changeStatus("posts", Number(row.id), { status: row.status === "published" ? "draft" : "published" })} className="text-xs font-semibold text-mirava-600 hover:underline">{row.status === "published" ? "Gỡ bài" : "Đăng bài"}</button><button onClick={() => void deleteRecord("posts", Number(row.id))} className="text-xs font-semibold text-red-600 hover:underline">Xóa</button></div></td></tr>)}</tbody></table></div>
        </section>
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 font-bold text-slate-900">Tạo bài viết</h2>
          <form onSubmit={(event) => void createRecord(event, "posts")} className="space-y-3">
            <label className="block text-sm font-medium">Tiêu đề<input required name="title" maxLength={240} className="admin-input" /></label>
            <label className="block text-sm font-medium">Slug<input required name="slug" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={255} placeholder="ten-bai-viet" className="admin-input" /></label>
            <div className="grid grid-cols-2 gap-3"><label className="text-sm font-medium">Ngôn ngữ<select name="language" className="admin-input"><option value="vi">Tiếng Việt</option><option value="en">English</option></select></label><label className="text-sm font-medium">Trạng thái<select name="status" className="admin-input"><option value="draft">Bản nháp</option><option value="published">Đăng ngay</option></select></label></div>
            <label className="block text-sm font-medium">Mô tả ngắn<textarea required name="excerpt" maxLength={2000} rows={2} className="admin-input" /></label>
            <label className="block text-sm font-medium">Nội dung<textarea required name="body" rows={8} className="admin-input" /></label>
            <label className="block text-sm font-medium">Ảnh bìa URL (không bắt buộc)<input name="cover_image" maxLength={500} className="admin-input" /></label>
            <button disabled={busy} className="rounded-md bg-mirava-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-mirava-700 disabled:opacity-60">Tạo bài viết</button>
          </form>
        </section>
      </div>}
      {editing && tab === "posts" && <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-4"><form onSubmit={(event) => void saveEdit(event, "posts")} className="max-h-[92vh] w-full max-w-2xl space-y-3 overflow-y-auto rounded-lg bg-white p-5 shadow-2xl"><div className="flex items-center justify-between"><h2 className="font-bold">Sửa bài viết</h2><button type="button" onClick={() => setEditing(null)} aria-label="Đóng">✕</button></div><label className="block text-sm font-medium">Tiêu đề<input required name="title" defaultValue={String(editing.title || "")} className="admin-input" /></label><label className="block text-sm font-medium">Slug<input required name="slug" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" defaultValue={String(editing.slug || "")} className="admin-input" /></label><div className="grid grid-cols-3 gap-3"><label className="text-sm font-medium">Ngôn ngữ<select name="language" defaultValue={String(editing.language)} className="admin-input"><option value="vi">Tiếng Việt</option><option value="en">English</option></select></label><label className="text-sm font-medium">Trạng thái<select name="status" defaultValue={String(editing.status)} className="admin-input"><option value="draft">Bản nháp</option><option value="published">Đã đăng</option></select></label></div><label className="block text-sm font-medium">Mô tả ngắn<textarea required name="excerpt" defaultValue={String(editing.excerpt || "")} rows={2} className="admin-input" /></label><label className="block text-sm font-medium">Nội dung<textarea required name="body" defaultValue={String(editing.body || "")} rows={8} className="admin-input" /></label><label className="block text-sm font-medium">Ảnh bìa URL<input name="cover_image" defaultValue={String(editing.cover_image || "")} className="admin-input" /></label><div className="flex gap-2"><button disabled={busy} className="rounded-md bg-mirava-600 px-4 py-2 text-sm font-semibold text-white">Lưu</button><button type="button" onClick={() => setEditing(null)} className="rounded-md border px-4 py-2 text-sm">Hủy</button></div></form></div>}
      {editing && tab === "faqs" && <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-4"><form onSubmit={(event) => void saveEdit(event, "faqs")} className="w-full max-w-lg space-y-3 rounded-lg bg-white p-5 shadow-2xl"><div className="flex items-center justify-between"><h2 className="font-bold">Sửa FAQ</h2><button type="button" onClick={() => setEditing(null)} aria-label="Đóng">✕</button></div><label className="block text-sm font-medium">Câu hỏi<input required name="question" defaultValue={String(editing.question || "")} className="admin-input" /></label><label className="block text-sm font-medium">Câu trả lời<textarea required name="answer" defaultValue={String(editing.answer || "")} rows={5} className="admin-input" /></label><div className="grid grid-cols-2 gap-3"><label className="text-sm font-medium">Ngôn ngữ<select name="language" defaultValue={String(editing.language)} className="admin-input"><option value="vi">Tiếng Việt</option><option value="en">English</option></select></label><label className="text-sm font-medium">Thứ tự<input name="sort_order" type="number" defaultValue={String(editing.sort_order || 0)} className="admin-input" /></label></div><label className="flex items-center gap-2 text-sm"><input name="published" type="checkbox" defaultChecked={Boolean(editing.published)} />Hiển thị công khai</label><div className="flex gap-2"><button disabled={busy} className="rounded-md bg-mirava-600 px-4 py-2 text-sm font-semibold text-white">Lưu</button><button type="button" onClick={() => setEditing(null)} className="rounded-md border px-4 py-2 text-sm">Hủy</button></div></form></div>}
      {editing && tab === "knowledge" && <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-4"><form onSubmit={(event) => void saveEdit(event, "knowledge")} className="w-full max-w-xl space-y-3 rounded-lg bg-white p-5 shadow-2xl"><div className="flex items-center justify-between"><h2 className="font-bold">Sửa dữ liệu nội bộ AI</h2><button type="button" onClick={() => setEditing(null)} aria-label="Đóng">✕</button></div><label className="block text-sm font-medium">Tên tài liệu<input required name="title" defaultValue={String(editing.title || "")} className="admin-input" /></label><label className="block text-sm font-medium">Ngôn ngữ<select name="language" defaultValue={String(editing.language)} className="admin-input"><option value="vi">Tiếng Việt</option><option value="en">English</option></select></label><label className="block text-sm font-medium">Nội dung<textarea required name="content" defaultValue={String(editing.content || "")} rows={10} className="admin-input" /></label><div className="flex gap-2"><button disabled={busy} className="rounded-md bg-mirava-600 px-4 py-2 text-sm font-semibold text-white">Lưu</button><button type="button" onClick={() => setEditing(null)} className="rounded-md border px-4 py-2 text-sm">Hủy</button></div></form></div>}

      {tab === "media" && <div className="space-y-5">
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-1 font-bold text-slate-900">Thư viện hình ảnh</h2><p className="mb-4 text-sm text-slate-500">JPEG, PNG, WebP hoặc GIF; tối đa 5 MB mỗi ảnh.</p>
          <form onSubmit={(event) => void uploadMedia(event)} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="block text-sm font-medium">Chọn ảnh<input required name="file" type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="mt-1.5 block w-full max-w-md text-sm file:mr-3 file:rounded-md file:border-0 file:bg-rose-50 file:px-3 file:py-2 file:font-semibold file:text-mirava-700 hover:file:bg-rose-100" /></label>
            <button disabled={busy} className="rounded-md bg-mirava-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-mirava-700 disabled:opacity-60">Tải ảnh lên</button>
          </form>
        </section>
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 font-bold text-slate-900">Ảnh đã tải ({rows.length})</h2>
          {rows.length === 0 ? <p className="text-sm text-slate-500">Chưa có ảnh nào được tải lên.</p> : <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{rows.map((row) => <article key={String(row.id)} className="overflow-hidden rounded-md border border-slate-200"><img src={`/uploads/${row.file_name}`} alt={String(row.original_name)} className="h-36 w-full bg-slate-100 object-cover" /><div className="p-3"><p title={String(row.original_name)} className="truncate text-xs font-semibold text-slate-700">{row.original_name}</p><p className="mt-1 text-[11px] text-slate-500">{Math.ceil(Number(row.file_size) / 1024)} KB</p><button onClick={() => void deleteRecord("media", Number(row.id))} className="mt-2 text-xs font-semibold text-red-600 hover:underline">Xóa ảnh</button></div></article>)}</div>}
        </section>
      </div>}

      {tab === "leads" && <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5"><h2 className="font-bold text-slate-900">Yêu cầu tư vấn ({rows.length})</h2><p className="mt-1 text-sm text-slate-500">Theo dõi và cập nhật trạng thái form liên hệ đã gửi.</p></div>
        <div className="overflow-x-auto"><table className="admin-table w-full min-w-[850px] text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th>Khách hàng</th><th>Dịch vụ</th><th>Lời nhắn</th><th>Ngày gửi</th><th>Trạng thái</th><th /></tr></thead><tbody>{rows.map((row) => <tr key={String(row.id)}><td><strong>{row.name}</strong><a className="mt-1 block text-mirava-600 hover:underline" href={`tel:${row.phone}`}>{row.phone}</a>{row.email && <a className="block text-xs text-slate-500 hover:underline" href={`mailto:${row.email}`}>{row.email}</a>}</td><td>{row.service}</td><td className="max-w-xs whitespace-pre-wrap">{row.message || "—"}</td><td className="whitespace-nowrap text-xs">{String(row.created_at || "").slice(0, 19)}</td><td><select value={String(row.status)} onChange={(event) => void changeStatus("leads", Number(row.id), { status: event.target.value })} className="rounded border border-slate-300 px-2 py-1 text-xs"><option value="new">Mới</option><option value="contacted">Đã liên hệ</option><option value="closed">Đã đóng</option></select></td><td><button onClick={() => void deleteRecord("leads", Number(row.id))} className="text-xs font-semibold text-red-600 hover:underline">Xóa</button></td></tr>)}</tbody></table>{rows.length === 0 && <p className="p-5 text-sm text-slate-500">Chưa có yêu cầu nào.</p>}</div>
      </section>}

      {tab === "faqs" && <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(350px,0.8fr)]">
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-200 p-5"><h2 className="font-bold text-slate-900">FAQ ({rows.length})</h2></div><div className="divide-y divide-slate-100">{rows.map((row) => <article key={String(row.id)} className="p-4"><div className="flex items-start justify-between gap-3"><div><strong className="text-sm text-slate-800">{row.question}</strong><p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{row.answer}</p><span className="mt-2 inline-block text-[11px] text-slate-400">{String(row.language).toUpperCase()}</span></div><div className="flex shrink-0 flex-col items-end gap-2"><button onClick={() => setEditing(row)} className="text-xs font-semibold text-slate-600">Sửa</button><button onClick={() => void changeStatus("faqs", Number(row.id), { published: !Boolean(row.published) })} className="text-xs font-semibold text-mirava-600">{row.published ? "Ẩn" : "Hiện"}</button><button onClick={() => void deleteRecord("faqs", Number(row.id))} className="text-xs font-semibold text-red-600">Xóa</button></div></div></article>)}</div></section>
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 font-bold text-slate-900">Thêm câu hỏi thường gặp</h2><form onSubmit={(event) => void createRecord(event, "faqs")} className="space-y-3"><label className="block text-sm font-medium">Câu hỏi<input required name="question" maxLength={500} className="admin-input" /></label><label className="block text-sm font-medium">Câu trả lời<textarea required name="answer" maxLength={10000} rows={5} className="admin-input" /></label><div className="grid grid-cols-2 gap-3"><label className="text-sm font-medium">Ngôn ngữ<select name="language" className="admin-input"><option value="vi">Tiếng Việt</option><option value="en">English</option></select></label><label className="text-sm font-medium">Thứ tự<input name="sort_order" type="number" defaultValue="0" className="admin-input" /></label></div><label className="flex items-center gap-2 text-sm"><input name="published" type="checkbox" defaultChecked className="rounded text-mirava-600" />Hiển thị công khai</label><button disabled={busy} className="rounded-md bg-mirava-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-mirava-700 disabled:opacity-60">Thêm FAQ</button></form></section>
      </div>}

      {tab === "knowledge" && <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(350px,0.8fr)]">
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-200 p-5"><h2 className="font-bold text-slate-900">Tài liệu trợ lý AI ({rows.length})</h2><p className="mt-1 text-sm text-slate-500">Nội dung ở đây được dùng để tìm ngữ cảnh trả lời cho khách.</p></div><div className="divide-y divide-slate-100">{rows.map((row) => <article key={String(row.id)} className="flex items-start justify-between gap-3 p-4"><div><strong className="text-sm text-slate-800">{row.title}</strong><p className="mt-1 line-clamp-4 whitespace-pre-wrap text-sm text-slate-600">{row.content}</p><span className="mt-2 inline-block text-[11px] text-slate-400">{String(row.language).toUpperCase()} · {String(row.updated_at || "").slice(0, 19)}</span></div><div className="flex shrink-0 flex-col gap-2"><button onClick={() => setEditing(row)} className="text-xs font-semibold text-slate-600">Sửa</button><button onClick={() => void deleteRecord("knowledge", Number(row.id))} className="text-xs font-semibold text-red-600">Xóa</button></div></article>)}</div></section>
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 font-bold text-slate-900">Thêm dữ liệu nội bộ</h2><form onSubmit={(event) => void createRecord(event, "knowledge")} className="space-y-3"><label className="block text-sm font-medium">Tên tài liệu<input required name="title" maxLength={240} placeholder="Chính sách dịch vụ, bảng giá..." className="admin-input" /></label><label className="block text-sm font-medium">Ngôn ngữ<select name="language" className="admin-input"><option value="vi">Tiếng Việt</option><option value="en">English</option></select></label><label className="block text-sm font-medium">Nội dung<textarea required name="content" rows={12} placeholder="Nhập nội dung nội bộ, thông tin dịch vụ, quy trình, chính sách..." className="admin-input" /></label><p className="text-xs leading-relaxed text-slate-500">Chỉ lưu thông tin được phép dùng để trả lời khách. Không nhập dữ liệu cá nhân nhạy cảm hoặc bí mật.</p><button disabled={busy} className="rounded-md bg-mirava-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-mirava-700 disabled:opacity-60">Lưu dữ liệu AI</button></form></section>
      </div>}
    </div>
    <style jsx global>{`.admin-input { display:block; width:100%; margin-top:.375rem; border:1px solid #cbd5e1; border-radius:.375rem; padding:.625rem .75rem; outline:none; } .admin-input:focus { border-color:#c91d24; box-shadow:0 0 0 2px rgba(201,29,36,.16); }`}</style>
  </main>;
}
