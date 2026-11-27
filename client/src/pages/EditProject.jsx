import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import LoadingPage from "../components/LoadingPage";
import ThemeToggle from "../components/ThemeToggle";
import { getOneProject, updateProject } from "../services/project.service";

function EditProject() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [project, setProject] = useState(null);
  const [projectName, setProjectName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProject = async () => {
      try {
        const response = await getOneProject(id);
        setProject(response.project);
        setProjectName(response.project.name);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load project.");
      }
    };

    fetchProject();
  }, [id]);

  const Savehandler = async (e) => {
    e.preventDefault();
    setError("");
    if (!projectName.trim()) {
      setError("Project name is required.");
      return;
    }

    try {
      setSaving(true);
      const response = await updateProject(id, {
        name: projectName.trim(),
      });

      setProject(response.project);
      setProjectName(response.project.name);
      navigate("/allprojects");
    } catch (err) {
      setError(err.response?.data?.message || "Could not update project.");
    } finally {
      setSaving(false);
    }
  };

  if (!project && !error) {
    return <LoadingPage message="Loading Project..." />;
  }

  return (
    <div className="min-h-screen bg-[#F8F8F5] dark:bg-[#111411] text-gray-800 dark:text-gray-100 p-5 md:p-10">
      <div className="max-w-xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link
            to="/allprojects"
            className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-[#526B50] dark:hover:text-[#8FB38C]"
          >
            <ArrowLeft size={17} />
            Back to Projects
          </Link>
          <ThemeToggle />
        </div>

        <h1 className="text-2xl font-bold mb-6">Edit Project</h1>

        {project ? (
          <form
            onSubmit={Savehandler}
            className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 sm:p-6"
          >
            <img
              src={project.image_url}
              alt={project.name}
              className="w-full h-56 sm:h-64 object-cover rounded-xl mb-6"
            />

            <label className="block mb-2 text-sm font-medium">Project Name</label>

            <input
              type="text"
              value={projectName}
              onChange={(e) => {
                setProjectName(e.target.value);
                if (error) setError("");
              }}
              className="w-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111411] rounded-lg p-3 text-sm outline-none focus:border-[#526B50] dark:focus:border-[#8FB38C]"
            />

            {error && <p className="text-sm text-red-500 mt-3">{error}</p>}

            <button
              type="submit"
              disabled={saving || !projectName.trim()}
              className="mt-6 w-full rounded-lg bg-[#526B50] py-3 text-sm font-medium text-white transition hover:bg-[#405640] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </form>
        ) : (
          <div className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-6">
            <p className="text-sm text-red-500">{error}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default EditProject;
