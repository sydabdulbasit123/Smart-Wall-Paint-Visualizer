import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Palette } from "lucide-react";
import { getAllProjects } from "../services/project.service";
import LoadingPage from "../components/LoadingPage";
import ThemeToggle from "../components/ThemeToggle";

function SavedDesigns() {
  const navigate = useNavigate();
  const [designs, setDesigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDesigns = async () => {
      try {
        const response = await getAllProjects();
        setDesigns(
          response.projects.filter((p) => p.visualizer?.painted_image_url),
        );
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load designs.");
      } finally {
        setLoading(false);
      }
    };

    fetchDesigns();
  }, []);

  if (loading) return <LoadingPage message="Loading Saved Designs" />;

  return (
    <div className="min-h-screen bg-[#F8F8F5] dark:bg-[#111411] text-gray-800 dark:text-gray-100 p-5 md:p-10">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-5">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-[#526B50] dark:hover:text-[#8FB38C]"
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </Link>
          <ThemeToggle />
        </div>

        <h1 className="text-2xl sm:text-3xl font-semibold">Saved Designs</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 mb-8">
          {designs.length} painted {designs.length === 1 ? "room" : "rooms"}
        </p>

        {error && <p className="text-sm text-red-500 mb-6">{error}</p>}

        {designs.length === 0 && !error ? (
          <div className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl py-20 text-center px-4">
            <Palette size={44} className="mx-auto text-[#A3B18A] mb-4" />
            <h3 className="text-lg font-semibold">No saved designs yet</h3>
            <p className="text-sm text-gray-400 mt-2">
              Paint a room in the visualizer and save it to see it here.
            </p>
            <Link
              to="/allprojects"
              className="inline-block mt-6 bg-[#526B50] text-white px-5 py-3 rounded-lg text-sm"
            >
              Open My Projects
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {designs.map((project) => (
              <button
                key={project._id}
                type="button"
                onClick={() => navigate(`/saved-design/${project._id}`)}
                className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden text-left group"
              >
                <img
                  src={project.visualizer.painted_image_url}
                  alt={`${project.name} painted`}
                  className="w-full h-56 object-cover group-hover:scale-105 transition duration-300"
                />
                <div className="p-5 flex items-center justify-between">
                  <div className="min-w-0 pr-3">
                    <h3 className="font-semibold truncate">{project.name}</h3>
                    <p className="text-xs text-gray-400 mt-1">
                      Updated {new Date(project.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className="w-7 h-7 rounded-full border border-gray-200 dark:border-gray-700 shrink-0"
                    style={{ backgroundColor: project.visualizer.colour }}
                  />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default SavedDesigns;
