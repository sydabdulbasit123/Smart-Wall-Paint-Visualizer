import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import ThemeToggle from "../components/ThemeToggle";
import {
  getStats,
  getUsers,
  getRecentDesigns,
  getAdminSettings,
  updateAdminSettings,
  getAdminColours,
  createColour,
  updateColour,
  deleteColour,
  getAdminPatterns,
  createPattern,
  updatePattern,
  deletePattern,
} from "../services/admin.service";

const TABS = ["Overview", "Colours", "Patterns", "Users & Activity", "Settings"];
const FINISHES = ["matte", "satin", "glossy"];
const input =
  "w-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111411] text-gray-800 dark:text-gray-100 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#526B50] dark:focus:border-[#8FB38C]";
const primaryBtn =
  "bg-[#526B50] text-white px-4 py-2 rounded-lg text-sm hover:bg-[#405640] transition disabled:opacity-60";
const errorOf = (err) => err.response?.data?.message || "Something went wrong";

function Card({ label, value }) {
  return (
    <div className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-5">
      <p className="text-xs text-gray-400">{label}</p>
      <p className="text-2xl font-semibold mt-1">{value}</p>
    </div>
  );
}

function Overview() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getStats()
      .then((res) => setStats(res.stats))
      .catch((err) => setError(errorOf(err)));
  }, []);

  if (error) return <p className="text-sm text-red-500">{error}</p>;
  if (!stats) return <p className="text-sm text-gray-500 dark:text-gray-400">Loading...</p>;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card label="Users" value={stats.users} />
        <Card label="Room images uploaded" value={stats.roomImages} />
        <Card label="Designs saved" value={stats.designs} />
        <Card label="Avg session (min)" value={stats.avgSessionMinutes} />
        <Card label="New users (7 days)" value={stats.newUsers} />
        <Card label="New designs (7 days)" value={stats.newDesigns} />
        <Card label="Avg rating (of 5)" value={stats.feedbackCount ? stats.avgRating : "-"} />
        <Card label="Feedback received" value={stats.feedbackCount} />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-5">
          <h3 className="font-semibold mb-3">Most used colours</h3>
          {stats.topColours.length === 0 ? (
            <p className="text-sm text-gray-400">No designs yet.</p>
          ) : (
            <ul className="space-y-2">
              {stats.topColours.map((c) => (
                <li key={c.hex} className="flex items-center gap-3 text-sm">
                  <span className="w-6 h-6 rounded-full border border-gray-200 dark:border-gray-700" style={{ backgroundColor: c.hex }} />
                  <span className="flex-1">{c.hex}</span>
                  <span className="text-gray-500 dark:text-gray-400">{c.count} uses</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-5">
          <h3 className="font-semibold mb-3">Recent feedback</h3>
          {stats.recentFeedback.length === 0 ? (
            <p className="text-sm text-gray-400">No feedback yet.</p>
          ) : (
            <ul className="space-y-3">
              {stats.recentFeedback.map((f) => (
                <li key={f._id} className="text-sm">
                  <p className="font-medium">
                    {f.user?.name || "User"} · {f.rating}/5
                  </p>
                  {f.comment && <p className="text-gray-500 dark:text-gray-400">{f.comment}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

const emptyColour = { name: "", hex: "#C2B280", brand: "", tags: "", finishes: FINISHES, active: true };

function ColoursTab() {
  const [colours, setColours] = useState([]);
  const [form, setForm] = useState(emptyColour);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await getAdminColours();
      setColours(res.colours);
    } catch (err) {
      setError(errorOf(err));
    }
  }, []);

  useEffect(() => {
    let active = true;
    getAdminColours()
      .then((res) => {
        if (active) setColours(res.colours);
      })
      .catch((err) => {
        if (active) setError(errorOf(err));
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleFinish = (finish) =>
    setForm((f) => ({
      ...f,
      finishes: f.finishes.includes(finish)
        ? f.finishes.filter((x) => x !== finish)
        : [...f.finishes, finish],
    }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const payload = {
      ...form,
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
    };

    try {
      setSaving(true);
      if (editingId) await updateColour(editingId, payload);
      else await createColour(payload);
      setForm(emptyColour);
      setEditingId(null);
      await load();
    } catch (err) {
      setError(errorOf(err));
    } finally {
      setSaving(false);
    }
  };

  const edit = (c) => {
    setEditingId(c._id);
    setForm({
      name: c.name,
      hex: c.hex,
      brand: c.brand || "",
      tags: (c.tags || []).join(", "),
      finishes: c.finishes?.length ? c.finishes : FINISHES,
      active: c.active,
    });
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete colour "${c.name}"?`)) return;
    try {
      await deleteColour(c._id);
      await load();
    } catch (err) {
      setError(errorOf(err));
    }
  };

  const toggleActive = async (c) => {
    try {
      await updateColour(c._id, { active: !c.active });
      await load();
    } catch (err) {
      setError(errorOf(err));
    }
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <form onSubmit={submit} className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3 h-fit">
        <h3 className="font-semibold">{editingId ? "Edit colour" : "Add colour"}</h3>
        <input className={input} placeholder="Name (e.g. Ocean Breeze Blue)" value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <div className="flex gap-2">
          <input type="color" value={form.hex} onChange={(e) => setForm({ ...form, hex: e.target.value })}
            className="h-10 w-14 border border-gray-200 dark:border-gray-700 rounded cursor-pointer bg-transparent" />
          <input className={input} value={form.hex} onChange={(e) => setForm({ ...form, hex: e.target.value })}
            placeholder="#AABBCC" required />
        </div>
        <input className={input} placeholder="Brand" value={form.brand}
          onChange={(e) => setForm({ ...form, brand: e.target.value })} />
        <input className={input} placeholder="Tags: Living Room, Accent" value={form.tags}
          onChange={(e) => setForm({ ...form, tags: e.target.value })} />
        <div className="flex flex-wrap gap-4 text-sm">
          {FINISHES.map((f) => (
            <label key={f} className="flex items-center gap-1 capitalize">
              <input type="checkbox" checked={form.finishes.includes(f)} onChange={() => toggleFinish(f)} />
              {f}
            </label>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
          Visible to users
        </label>
        {error && <p className="text-sm text-red-500">{error}</p>}
        <div className="flex gap-2">
          <button className={primaryBtn} disabled={saving}>{saving ? "Saving..." : editingId ? "Update" : "Add"}</button>
          {editingId && (
            <button type="button" className="px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm"
              onClick={() => { setEditingId(null); setForm(emptyColour); }}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-2 bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[520px]">
          <thead className="text-left text-gray-400 text-xs">
            <tr><th className="p-3">Colour</th><th>Brand</th><th>Finishes</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {colours.map((c) => (
              <tr key={c._id} className="border-t border-gray-100 dark:border-gray-800">
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full border border-gray-200 dark:border-gray-700 shrink-0" style={{ backgroundColor: c.hex }} />
                    <div><p className="font-medium">{c.name}</p><p className="text-xs text-gray-400">{c.hex}</p></div>
                  </div>
                </td>
                <td>{c.brand || "-"}</td>
                <td className="capitalize">{c.finishes?.join(", ")}</td>
                <td>
                  <button type="button" onClick={() => toggleActive(c)}
                    className={`text-xs px-2 py-1 rounded-full ${c.active ? "bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400" : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"}`}>
                    {c.active ? "Active" : "Hidden"}
                  </button>
                </td>
                <td className="pr-3 text-right whitespace-nowrap">
                  <button type="button" onClick={() => edit(c)} className="p-2 text-gray-500 dark:text-gray-300" aria-label="Edit"><Pencil size={16} /></button>
                  <button type="button" onClick={() => remove(c)} className="p-2 text-red-500" aria-label="Delete"><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
            {colours.length === 0 && (
              <tr><td colSpan={5} className="p-6 text-center text-gray-400">
                No colours yet. Add one, or run <code>npm run seed:colors</code> on the server.
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const emptyPattern = { name: "", category: "", description: "", scale: 1, active: true };

function PatternsTab() {
  const [patterns, setPatterns] = useState([]);
  const [form, setForm] = useState(emptyPattern);
  const [editingId, setEditingId] = useState(null);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await getAdminPatterns();
      setPatterns(res.patterns);
    } catch (err) {
      setError(errorOf(err));
    }
  }, []);

  useEffect(() => {
    let active = true;
    getAdminPatterns()
      .then((res) => {
        if (active) setPatterns(res.patterns);
      })
      .catch((err) => {
        if (active) setError(errorOf(err));
      });
    return () => {
      active = false;
    };
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      setSaving(true);
      if (editingId) {
        await updatePattern(editingId, {
          name: form.name,
          category: form.category,
          description: form.description,
          scale: Number(form.scale),
          active: form.active,
        });
        setEditingId(null);
        setForm(emptyPattern);
      } else {
        if (!file) {
          setError("Choose a JPG or PNG texture image.");
          setSaving(false);
          return;
        }
        const data = new FormData();
        data.append("name", form.name);
        data.append("category", form.category);
        data.append("description", form.description);
        data.append("scale", form.scale);
        data.append("image", file);
        await createPattern(data);
        setForm(emptyPattern);
        setFile(null);
        e.target.reset();
      }
      await load();
    } catch (err) {
      setError(errorOf(err));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (p) => {
    setEditingId(p._id);
    setError("");
    setFile(null);
    setForm({
      name: p.name,
      category: p.category || "",
      description: p.description || "",
      scale: p.scale ?? 1,
      active: p.active ?? true,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setError("");
    setForm(emptyPattern);
  };

  const toggleActive = async (p) => {
    try {
      await updatePattern(p._id, { active: !p.active });
      await load();
    } catch (err) {
      setError(errorOf(err));
    }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete pattern "${p.name}"?`)) return;
    try {
      await deletePattern(p._id);
      if (editingId === p._id) cancelEdit();
      await load();
    } catch (err) {
      setError(errorOf(err));
    }
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <form onSubmit={submit} className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3 h-fit">
        <h3 className="font-semibold">
          {editingId ? "Edit pattern / wallpaper" : "Add pattern / wallpaper"}
        </h3>
        <input className={input} placeholder="Name" value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input className={input} placeholder="Category (Floral, Geometric...)" value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })} />
        <input className={input} placeholder="Description" value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <label className="text-xs text-gray-500 dark:text-gray-400 block">
          Tile scale (0.2 - 5)
          <input className={`${input} mt-1`} type="number" step="0.1" min="0.2" max="5" value={form.scale}
            onChange={(e) => setForm({ ...form, scale: e.target.value })} />
        </label>
        {editingId ? (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
            Visible to users
          </label>
        ) : (
          <input type="file" accept="image/jpeg,image/png" onChange={(e) => setFile(e.target.files[0] || null)} className="text-sm w-full" />
        )}
        {error && <p className="text-sm text-red-500">{error}</p>}
        <div className="flex gap-2">
          <button className={primaryBtn} disabled={saving}>
            {saving ? "Saving..." : editingId ? "Update pattern" : "Add pattern"}
          </button>
          {editingId && (
            <button type="button" onClick={cancelEdit} className="px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm">
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 h-fit">
        {patterns.map((p) => (
          <div key={p._id} className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
            <img src={p.image_url} alt={p.name} className="w-full h-28 object-cover" />
            <div className="p-3">
              <p className="text-sm font-medium truncate">{p.name}</p>
              <p className="text-xs text-gray-400 truncate">{p.category || "No category"} · x{p.scale}</p>
              <div className="flex items-center justify-between mt-2">
                <button type="button" onClick={() => toggleActive(p)}
                  className={`text-xs px-2 py-1 rounded-full ${p.active ? "bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400" : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"}`}>
                  {p.active ? "Active" : "Hidden"}
                </button>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => startEdit(p)} className="p-1 text-gray-500 dark:text-gray-300" aria-label="Edit"><Pencil size={16} /></button>
                  <button type="button" onClick={() => remove(p)} className="p-1 text-red-500" aria-label="Delete"><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
          </div>
        ))}
        {patterns.length === 0 && <p className="text-sm text-gray-400 col-span-full">No patterns yet.</p>}
      </div>
    </div>
  );
}

function UsersTab() {
  const [users, setUsers] = useState([]);
  const [designs, setDesigns] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getUsers(), getRecentDesigns()])
      .then(([u, d]) => {
        setUsers(u.users);
        setDesigns(d.designs);
      })
      .catch((err) => setError(errorOf(err)));
  }, []);

  return (
    <div className="space-y-8">
      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[520px]">
          <thead className="text-left text-gray-400 text-xs">
            <tr><th className="p-3">User</th><th>Role</th><th>Projects</th><th>Designs</th><th>Joined</th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id} className="border-t border-gray-100 dark:border-gray-800">
                <td className="p-3"><p className="font-medium capitalize">{u.name}</p><p className="text-xs text-gray-400">{u.email}</p></td>
                <td className="capitalize">{u.role}</td>
                <td>{u.projects}</td>
                <td>{u.designs}</td>
                <td>{new Date(u.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <h3 className="font-semibold mb-3">Recently saved designs</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {designs.map((d) => (
            <a key={d._id} href={d.painted_image_url} target="_blank" rel="noreferrer"
              className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
              <img src={d.painted_image_url} alt={d.name} className="w-full h-24 object-cover" />
              <div className="p-2">
                <p className="text-xs font-medium truncate">{d.name}</p>
                <p className="text-xs text-gray-400 truncate">{d.user?.name} · {d.project?.name}</p>
              </div>
            </a>
          ))}
          {designs.length === 0 && <p className="text-sm text-gray-400">No designs saved yet.</p>}
        </div>
      </div>
    </div>
  );
}

function SettingsTab() {
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    getAdminSettings()
      .then((res) => setForm(res.settings))
      .catch((err) => setMessage(errorOf(err)));
  }, []);

  if (!form) return <p className="text-sm text-gray-500 dark:text-gray-400">{message || "Loading..."}</p>;

  const submit = async (e) => {
    e.preventDefault();
    try {
      const res = await updateAdminSettings({
        siteName: form.siteName,
        allowRegistration: form.allowRegistration,
        maxDesignsPerProject: Number(form.maxDesignsPerProject),
        disclaimer: form.disclaimer,
      });
      setForm(res.settings);
      setMessage("Settings saved.");
    } catch (err) {
      setMessage(errorOf(err));
    }
  };

  return (
    <form onSubmit={submit} className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 max-w-xl space-y-4">
      <label className="block text-sm">Site name
        <input className={`${input} mt-1`} value={form.siteName} onChange={(e) => setForm({ ...form, siteName: e.target.value })} />
      </label>
      <label className="block text-sm">Max saved designs per project
        <input className={`${input} mt-1`} type="number" min="1" max="50" value={form.maxDesignsPerProject}
          onChange={(e) => setForm({ ...form, maxDesignsPerProject: e.target.value })} />
      </label>
      <label className="block text-sm">Preview disclaimer shown in the visualizer
        <textarea className={`${input} mt-1`} rows={3} maxLength={500} value={form.disclaimer}
          onChange={(e) => setForm({ ...form, disclaimer: e.target.value })} />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.allowRegistration}
          onChange={(e) => setForm({ ...form, allowRegistration: e.target.checked })} />
        Allow new registrations
      </label>
      <button className={primaryBtn}>Save settings</button>
      {message && <p className="text-sm text-gray-500 dark:text-gray-400">{message}</p>}
    </form>
  );
}

function AdminPanel() {
  const [tab, setTab] = useState(TABS[0]);

  return (
    <div className="min-h-screen bg-[#F8F8F5] dark:bg-[#111411] text-gray-800 dark:text-gray-100 p-5 md:p-10">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-5">
          <Link to="/dashboard" className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-[#526B50] dark:hover:text-[#8FB38C]">
            <ArrowLeft size={17} />
            Back to Dashboard
          </Link>
          <ThemeToggle />
        </div>

        <h1 className="text-2xl sm:text-3xl font-semibold">Admin Panel</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 mb-6">Manage colours, patterns, users and system settings.</p>

        <div className="flex flex-wrap gap-2 mb-8">
          {TABS.map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-sm border transition ${
                tab === t
                  ? "bg-[#526B50] text-white border-[#526B50]"
                  : "bg-white dark:bg-[#181C18] text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-800"
              }`}>
              {t}
            </button>
          ))}
        </div>

        {tab === "Overview" && <Overview />}
        {tab === "Colours" && <ColoursTab />}
        {tab === "Patterns" && <PatternsTab />}
        {tab === "Users & Activity" && <UsersTab />}
        {tab === "Settings" && <SettingsTab />}
      </div>
    </div>
  );
}

export default AdminPanel;
