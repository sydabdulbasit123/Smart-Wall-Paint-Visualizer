import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Search,
  FolderOpen,
  Trash2,
  Pencil,
  Eye,
} from "lucide-react";
import { getAllProjects } from "../services/project.service";
import useProject from "../hooks/useproject";
import LoadingPage from "../components/LoadingPage";
import ThemeToggle from "../components/ThemeToggle";

function MyProjects() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState("");
  const [fetchError, setFetchError] = useState("");

  const { DeleteProjecthandler, error, loading } = useProject();

  const deletehandler = async (id) => {
    try {
      if (!window.confirm("Delete this project and its images?")) return;
      await DeleteProjecthandler(id);
      setProjects((prevProjects) =>
        prevProjects.filter((project) => project._id !== id),
      );
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await getAllProjects();
        setProjects(response.projects);
      } catch (err) {
        setFetchError(err.response?.data?.message || "Unable to load projects.");
      }
    };

    fetchProjects();
  }, []);

  const filteredProjects = projects.filter((project) =>
    project.name.toLowerCase().includes(search.toLowerCase()),
  );

  if (loading) {
    return <LoadingPage message="Deleting Project" />;
  }

  return (
    <div className="min-h-screen bg-[#F8F8F5] dark:bg-[#111411] text-gray-800 dark:text-gray-100 p-5 md:p-10">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 mb-8 md:mb-10">
          <div>
            <div className="flex items-center justify-between sm:justify-start gap-4 mb-4">
              <Link
                to="/dashboard"
                className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-[#526B50] dark:hover:text-[#8FB38C]"
              >
                <ArrowLeft size={17} />
                Back to Dashboard
              </Link>
              <ThemeToggle className="sm:hidden" />
            </div>

            <h1 className="text-2xl sm:text-3xl font-semibold">My Projects</h1>

            <p className="text-gray-500 dark:text-gray-400 text-sm mt-2">
              Manage all your room designs in one place.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle className="hidden sm:inline-flex" />
            <Link
              to="/create"
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-[#526B50] text-white px-5 py-3 rounded-lg text-sm hover:bg-[#405640] transition"
            >
              <Plus size={18} />
              New Project
            </Link>
          </div>
        </div>

        {(fetchError || error) && (
          <p className="text-sm text-red-500 mb-6">{fetchError || error}</p>
        )}

        {/* Search and Count */}
        <div className="flex flex-col sm:flex-row justify-between gap-4 mb-7">
          <div className="relative w-full sm:max-w-sm">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className="w-full bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-xl pl-11 pr-4 py-3 text-sm outline-none focus:border-[#526B50] dark:focus:border-[#8FB38C]"
            />
          </div>

          <p className="text-sm text-gray-500 dark:text-gray-400 self-start sm:self-center">
            {projects.length} {projects.length === 1 ? "Project" : "Projects"}
          </p>
        </div>

        {/* Projects Grid */}
        {filteredProjects.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <div
                key={project._id}
                className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden group"
              >
                <div className="overflow-hidden">
                  <img
                    onClick={() => navigate(`/visualizer/${project._id}`)}
                    src={project.image_url}
                    alt={project.name}
                    className="w-full h-56 object-cover cursor-pointer group-hover:scale-105 transition duration-300"
                  />
                </div>

                <div className="p-5">
                  <div className="flex justify-between items-center gap-2">
                    <h3 className="font-semibold truncate">
                      {project.name.replace(/^"|"$/g, "")}
                    </h3>

                    <div
                      className="w-7 h-7 rounded-full border border-gray-200 dark:border-gray-700 shrink-0"
                      style={{
                        backgroundColor: project.details?.hex || "#FFFFFF",
                      }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-3">
                    Created: {new Date(project.createdAt).toLocaleDateString()}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                    <button
                      type="button"
                      onClick={() => navigate(`/edit/${project._id}`)}
                      className="flex-1 min-w-[90px] flex items-center justify-center gap-1.5 rounded-lg border border-[#526B50] dark:border-[#8FB38C] px-3 py-2 text-sm font-medium text-[#526B50] dark:text-[#8FB38C] transition hover:bg-[#526B50] hover:text-white dark:hover:bg-[#526B50] dark:hover:text-white"
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    <button
                      onClick={() => deletehandler(project._id)}
                      type="button"
                      className="flex-1 min-w-[90px] flex items-center justify-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900/50 px-3 py-2 text-sm font-medium text-red-500 transition hover:bg-red-500 hover:text-white"
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>

                    {project.visualizer?.painted_image_url && (
                      <button
                        type="button"
                        onClick={() => navigate(`/saved-design/${project._id}`)}
                        className="w-full sm:w-auto flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-[#526B50] dark:border-[#8FB38C] px-3 py-2 text-sm font-medium text-[#526B50] dark:text-[#8FB38C] transition hover:bg-[#526B50] hover:text-white"
                      >
                        <Eye size={15} />
                        View Design
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl py-20 text-center px-4">
            <FolderOpen size={48} className="mx-auto text-[#A3B18A] mb-4" />

            <h3 className="text-lg font-semibold">No projects found</h3>

            <p className="text-sm text-gray-400 mt-2">
              Try another search or create a new project.
            </p>

            <Link
              to="/create"
              className="inline-flex items-center gap-2 mt-6 bg-[#526B50] text-white px-5 py-3 rounded-lg text-sm"
            >
              <Plus size={17} />
              Create Project
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default MyProjects;
