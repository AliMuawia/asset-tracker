import { useEffect, useState } from "react";
import "./App.css";

const API = `http://${window.location.hostname}:5000`;
const CATEGORIES = ["Laptop", "Monitor", "Printer", "Furniture", "Tool", "Other"];

const NAV = [
  { key: "dashboard", label: "Dashboard", icon: "📊" },
  { key: "add", label: "Add Asset", icon: "➕" },
  { key: "records", label: "Records", icon: "📋" },
];

// Server UTC time deta hai, yahan local time mein badalte hain
const formatDate = (s) => new Date(s.replace(" ", "T") + "Z").toLocaleString();

export default function App() {
  const [page, setPage] = useState("dashboard"); // default page
  const [allAssets, setAllAssets] = useState([]); // dashboard ke liye
  const [assets, setAssets] = useState([]); // records page (search ke saath)
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [editingId, setEditingId] = useState(null); // null = naya record
  const [assetId, setAssetId] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [photo, setPhoto] = useState(null);
  const [fileKey, setFileKey] = useState(0);
  const [message, setMessage] = useState(null);

  // Agar category list mein na ho (automation se aayi ho) to bhi dropdown mein dikhe
  const categoryOptions = CATEGORIES.includes(category)
    ? CATEGORIES
    : [...CATEGORIES, category];

  async function loadAll() {
    try {
      const res = await fetch(`${API}/api/assets`);
      setAllAssets(await res.json());
    } catch {
      setMessage({ type: "error", text: "Server se connect nahi ho saka" });
    }
  }

  async function loadSearch() {
    try {
      const res = await fetch(
        `${API}/api/assets?asset_id=${encodeURIComponent(search)}`
      );
      setAssets(await res.json());
    } catch {
      setMessage({ type: "error", text: "Server se connect nahi ho saka" });
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    loadSearch();
  }, [search]);

  function refresh() {
    loadAll();
    loadSearch();
  }

  // Message 3 second baad khud hat jaye
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 3000);
    return () => clearTimeout(t);
  }, [message]);

  function resetForm() {
    setEditingId(null);
    setAssetId("");
    setCategory(CATEGORIES[0]);
    setPhoto(null);
    setFileKey((k) => k + 1);
  }

  // Sidebar se page badalna (edit adhura chhor do to form reset ho jaye)
  function go(key) {
    if (key !== "add") resetForm();
    setPage(key);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const formData = new FormData();
    formData.append("asset_id", assetId.trim());
    formData.append("category", category);
    if (photo) formData.append("photo", photo);

    const isEdit = editingId !== null;
    try {
      const res = await fetch(
        isEdit ? `${API}/api/assets/${editingId}` : `${API}/api/assets`,
        { method: isEdit ? "PUT" : "POST", body: formData }
      );
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.error });
        return;
      }
      setMessage({
        type: "success",
        text: isEdit ? "Record updated" : "Record saved",
      });
      resetForm();
      refresh();
      if (isEdit) setPage("records"); // edit ke baad records par wapas
    } catch {
      setMessage({ type: "error", text: "Could not connect to server" });
    }
  }

  async function openRecord(id) {
    try {
      const res = await fetch(`${API}/api/assets/${id}`);
      setSelected(await res.json());
    } catch {
      setMessage({ type: "error", text: "Server se connect nahi ho saka" });
    }
  }

  function startEdit() {
    setEditingId(selected.id);
    setAssetId(selected.asset_id);
    setCategory(selected.category);
    setPhoto(null);
    setFileKey((k) => k + 1);
    setSelected(null);
    setPage("add");
  }

  async function deleteRecord() {
    if (!window.confirm(`Delete ${selected.asset_id}?`)) return;
    try {
      const res = await fetch(`${API}/api/assets/${selected.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      setSelected(null);
      setMessage({ type: "success", text: "Record deleted" });
      refresh();
    } catch {
      setMessage({ type: "error", text: "Could not delete" });
    }
  }

  // ---------- Dashboard ke numbers ----------
  const total = allAssets.length;
  const automated = allAssets.filter((a) => a.source === "automated").length;
  const manual = total - automated;
  const byCategory = Object.entries(
    allAssets.reduce((acc, a) => {
      acc[a.category] = (acc[a.category] || 0) + 1;
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]);
  const maxCount = byCategory.length ? byCategory[0][1] : 1;
  const recent = allAssets.slice(0, 5);

  // ---------- Pages ----------
  const dashboardPage = (
    <>
      <h1>Dashboard</h1>
      <div className="stats">
        <div className="card stat">
          <span>Total Assets</span>
          <strong>{total}</strong>
        </div>
        <div className="card stat">
          <span>Categories</span>
          <strong>{byCategory.length}</strong>
        </div>
        <div className="card stat">
          <span>Manual Entries</span>
          <strong>{manual}</strong>
        </div>
        <div className="card stat">
          <span>Automated Entries</span>
          <strong>{automated}</strong>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Category ke hisaab se</h2>
          {byCategory.length === 0 && <p className="muted">	No data yet.</p>}
          {byCategory.map(([name, count]) => (
            <div className="bar-row" key={name}>
              <span className="bar-label">{name}</span>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{ width: `${(count / maxCount) * 100}%` }}
                />
              </div>
              <span className="bar-count">{count}</span>
            </div>
          ))}
        </div>

        <div className="card">
          <h2>Latest Entries</h2>
          {recent.length === 0 && <p className="muted">No records yet.</p>}
          {recent.map((a) => (
            <div className="recent-row" key={a.id} onClick={() => openRecord(a.id)}>
              {a.photo_path ? (
                <img className="thumb" src={API + a.photo_path} alt="" />
              ) : (
                <div className="thumb empty">—</div>
              )}
              <div>
                <strong>{a.asset_id}</strong>
                <div className="muted small">
                  {a.category} • {formatDate(a.created_at)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );

  const addPage = (
    <>
      <h1>{editingId ? "" : "Edit Asset"}</h1>
      <form className="card form-card" onSubmit={handleSubmit}>
        <label>Asset ID</label>
        <input
          value={assetId}
          onChange={(e) => setAssetId(e.target.value)}
          placeholder="e.g. A-001"
          required
        />
        <label>Category</label>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {categoryOptions.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <label>{editingId ? "New Photo (optional)" : "Photo"}</label>
        <input
          key={fileKey}
          type="file"
          accept="image/*"
          onChange={(e) => setPhoto(e.target.files[0])}
        />
        <div className="actions">
          <button type="submit">{editingId ? "Update" : "Save"}</button>
          {editingId && (
            <button
              type="button"
              className="secondary"
              onClick={() => {
                resetForm();
                setPage("records");
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </>
  );

  const recordsPage = (
    <>
      <h1>Records ({assets.length})</h1>
      <div className="card">
        <input
          placeholder="Search by Asset ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Photo</th>
                <th>Asset ID</th>
                <th>Category</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {assets.map((a) => (
                <tr key={a.id} onClick={() => openRecord(a.id)}>
                  <td>
                    {a.photo_path ? (
                      <img className="thumb" src={API + a.photo_path} alt="" />
                    ) : (
                      <div className="thumb empty">—</div>
                    )}
                  </td>
                  <td>{a.asset_id}</td>
                  <td>
                    <span className="badge">{a.category}</span>
                  </td>
                  <td>{formatDate(a.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {assets.length === 0 && <p className="muted">No records found.</p>}
        </div>
      </div>
    </>
  );

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">📦 Asset Tracker</div>
        <nav>
          {NAV.map((n) => (
            <button
              key={n.key}
              className={`nav-btn ${page === n.key ? "active" : ""}`}
              onClick={() => go(n.key)}
            >
              <span className="nav-icon">{n.icon}</span>
              <span>{n.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="main">
        {page === "dashboard" && dashboardPage}
        {page === "add" && addPage}
        {page === "records" && recordsPage}
      </main>

      {message && <div className={`toast ${message.type}`}>{message.text}</div>}

      {selected && (
        <div className="overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{selected.asset_id}</h2>
            <p>Category: {selected.category}</p>
            <p>Created: {formatDate(selected.created_at)}</p>
            <p>Source: {selected.source}</p>
            {selected.photo_path ? (
              <img className="full" src={API + selected.photo_path} alt="" />
            ) : (
              <p className="muted">No Photo</p>
            )}
            <div className="actions">
              <button onClick={startEdit}>Edit</button>
              <button className="danger" onClick={deleteRecord}>
                Delete
              </button>
              <button className="secondary" onClick={() => setSelected(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}