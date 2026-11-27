import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Download, Paintbrush, Trash2 } from "lucide-react";
import { getOneProject } from "../services/project.service";
import { getDesigns, deleteDesign } from "../services/design.service";
import LoadingPage from "../components/LoadingPage";
import ThemeToggle from "../components/ThemeToggle";

function SavedDesign() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [designs, setDesigns] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const [projectRes, designRes] = await Promise.all([getOneProject(id), getDesigns(id)]);
        setProject(projectRes.project);
        setDesigns(designRes.designs);
        setSelectedId(designRes.designs[0]?._id ?? null);
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load this project.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const selected = designs.find((d) => d._id === selectedId);

  const download = async () => {
    try {
      const response = await fetch(selected.painted_image_url);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${project.name}-${selected.name}.jpg`.replace(/\s+/g, "-");
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("Download failed. Please try again.");
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete "${selected.name}"? This cannot be undone.`)) return;
    try {
      await deleteDesign(id, selected._id);
      const rest = designs.filter((d) => d._id !== selected._id);
      setDesigns(rest);
      setSelectedId(rest[0]?._id ?? null);
    } catch (err) {
      alert(err.response?.data?.message || "Could not delete the design.");
    }
  };

  if (loading) return <LoadingPage message="Loading Saved Designs" />;

  return (
    <div className="min-h-screen bg-[#F8F8F5] dark:bg-[#111411] text-gray-800 dark:text-gray-100 p-5 md:p-10">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-5">
          <Link
            to="/saved-designs"
            className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-[#526B50] dark:hover:text-[#8FB38C]"
          >
            <ArrowLeft size={17} />
            Back to Saved Designs
          </Link>
          <ThemeToggle />
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}

        {project && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <h1 className="text-2xl sm:text-3xl font-semibold">{project.name}</h1>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {designs.length} saved {designs.length === 1 ? "design" : "designs"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/visualizer/${id}`)}
                className="flex items-center gap-2 bg-[#526B50] text-white px-5 py-3 rounded-lg text-sm hover:bg-[#405640] transition"
              >
                <Paintbrush size={17} />
                Open in Visualizer
              </button>
            </div>

            {!selected ? (
              <div className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl py-16 text-center text-sm text-gray-500 dark:text-gray-400">
                No saved designs for this project yet.
              </div>
            ) : (
              <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-4">
                  <img
                    src={showOriginal ? project.image_url : selected.painted_image_url}
                    alt={showOriginal ? "Original room" : selected.name}
                    className="w-full rounded-xl"
                  />
                  <div className="flex flex-wrap gap-3 mt-4">
                    <button
                      type="button"
                      onClick={() => setShowOriginal((v) => !v)}
                      className="px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-[#222722]"
                    >
                      {showOriginal ? "Show painted" : "Show original"}
                    </button>
                    <button
                      type="button"
                      onClick={download}
                      className="flex items-center gap-2 px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-[#222722]"
                    >
                      <Download size={16} /> Download
                    </button>
                    <button
                      type="button"
                      onClick={remove}
                      className="flex items-center gap-2 px-4 py-2 border border-red-200 dark:border-red-900/50 text-red-500 rounded-lg text-sm hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <Trash2 size={16} /> Delete
                    </button>
                  </div>
                </div>

                <div className="space-y-5">
                  <div className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-4">
                    <h2 className="font-semibold">{selected.name}</h2>
                    <p className="text-xs text-gray-400 mb-3">
                      Saved {new Date(selected.createdAt).toLocaleString()}
                    </p>
                    <ul className="space-y-2">
                      {selected.layers.map((layer, index) => (
                        <li key={index} className="flex items-center gap-3 text-sm">
                          {layer.type === "pattern" ? (
                            <span className="w-6 h-6 rounded border border-gray-200 dark:border-gray-700 text-[10px] flex items-center justify-center">P</span>
                          ) : (
                            <span
                              className="w-6 h-6 rounded-full border border-gray-200 dark:border-gray-700"
                              style={{ backgroundColor: layer.hex }}
                            />
                          )}
                          <span className="flex-1 truncate">
                            {layer.type === "pattern" ? layer.pattern_name || "Pattern" : layer.hex}
                          </span>
                          <span className="text-xs text-gray-400 capitalize">
                            {layer.finish} · {Math.round(layer.opacity * 100)}%
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-4">
                    <h3 className="text-sm font-semibold mb-3">Design trials</h3>
                    <div className="grid grid-cols-3 gap-3">
                      {designs.map((d) => (
                        <button
                          key={d._id}
                          type="button"
                          onClick={() => {
                            setSelectedId(d._id);
                            setShowOriginal(false);
                          }}
                          className={`rounded-lg overflow-hidden border-2 ${
                            d._id === selectedId ? "border-[#526B50] dark:border-[#8FB38C]" : "border-transparent"
                          }`}
                        >
                          <img src={d.painted_image_url} alt={d.name} className="w-full h-16 object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default SavedDesign;
