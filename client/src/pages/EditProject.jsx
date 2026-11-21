import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import LoadingPage from "../components/LoadingPage";
import { getOneProject, updateProject } from "../services/project.service";

function EditProject() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [project, setProject] = useState(null);
  const [projectName, setProjectName] = useState("");

  useEffect(() => {
    const fetchProject = async () => {
      try {
        const response = await getOneProject(id);

        setProject(response.project);
        setProjectName(response.project.name);
      } catch (error) {
        console.log(error);
      }
    };

    fetchProject();
  }, [id]);

  const Savehandler = async () => {
    try {
      const response = await updateProject(id, {
        name: projectName,
      });

      setProject(response.project);
      setProjectName(response.project.name);

      navigate("/allprojects");
    } catch (error) {
      console.log(error.response?.data || error);
    }
  };

  if (!project) {
    return <LoadingPage message="Loading Project..." />;
  }

  return (
    <div className="min-h-screen bg-[#F8F8F5] p-6">
      <div className="max-w-xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Edit Project</h1>

        <img
          src={project.image_url}
          alt={project.name}
          className="w-full h-64 object-cover rounded-xl mb-6"
        />

        <label className="block mb-2 font-medium">Project Name</label>

        <input
          type="text"
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          className="w-full border rounded-lg p-3"
        />
        <button
          type="button"
          onClick={Savehandler}
          className="mt-6 w-full rounded-lg bg-[#526B50] py-3 text-sm font-medium text-white transition hover:bg-[#405640] disabled:cursor-not-allowed disabled:opacity-60"
        >
          Save
        </button>
      </div>
    </div>
  );
}

export default EditProject;
