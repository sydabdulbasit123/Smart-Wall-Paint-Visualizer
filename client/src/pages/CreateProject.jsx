import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Upload, ImagePlus } from "lucide-react";
import useProject from "../hooks/useproject";
import LoadingPage from "../components/LoadingPage";
import ThemeToggle from "../components/ThemeToggle";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png"];

function CreateProject() {
  const navigate = useNavigate();

  const [projectName, setProjectName] = useState("");
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [localError, setLocalError] = useState("");

  const { createprojecthandler, loading, error } = useProject();

  const handleImage = (e) => {
    setLocalError("");
    const file = e.target.files[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setLocalError("Only JPG and PNG images are allowed.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setLocalError("Image must be 5 MB or smaller.");
      return;
    }

    setImagePreview(URL.createObjectURL(file));
    setImage(file);
  };

  const Submithandler = async () => {
    setLocalError("");
    if (!projectName.trim()) {
      setLocalError("Project name is required.");
      return;
    }
    if (!image) {
      setLocalError("Please upload a JPG or PNG room photo.");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("name", projectName.trim());
      formData.append("image", image);

      await createprojecthandler(formData);
      setImagePreview(null);
      setProjectName("");
      navigate("/dashboard");
    } catch (err) {
      console.log("Backend Error:", err.response?.data);
    }
  };

  if (loading) {
    return <LoadingPage message="Creating your project..." />;
  }

  return (
    <div className="min-h-screen bg-[#F8F8F5] dark:bg-[#111411] text-gray-800 dark:text-gray-100 p-5 md:p-10">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-[#526B50] dark:hover:text-[#8FB38C]"
          >
            <ArrowLeft size={18} />
            Back to Dashboard
          </Link>
          <ThemeToggle />
        </div>

        <h1 className="text-2xl sm:text-3xl font-semibold">
          Create New Project
        </h1>

        <p className="text-gray-500 dark:text-gray-400 mt-2 mb-8 text-sm sm:text-base">
          Upload your room photo and give your project a name.
        </p>

        <div className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 sm:p-6 md:p-8">
          <label className="block text-sm font-medium mb-2">Project Name</label>

          <input
            type="text"
            value={projectName}
            onChange={(e) => {
              setProjectName(e.target.value);
              if (localError) setLocalError("");
            }}
            placeholder="e.g. My Living Room"
            className="w-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111411] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#526B50] dark:focus:border-[#8FB38C]"
          />

          <label className="block text-sm font-medium mt-7 mb-3">
            Upload Room Image (JPG / PNG, max 5 MB)
          </label>

          <label className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl min-h-64 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 dark:hover:bg-[#1F241F] transition overflow-hidden">
            {image ? (
              <img
                src={imagePreview}
                alt="Room preview"
                className="w-full h-64 object-cover"
              />
            ) : (
              <div className="p-6 text-center">
                <ImagePlus size={42} className="text-[#526B50] dark:text-[#8FB38C] mx-auto mb-3" />

                <p className="font-medium text-gray-700 dark:text-gray-200">
                  Click to upload an image
                </p>

                <p className="text-xs text-gray-400 mt-2">PNG, JPG or JPEG (max 5 MB)</p>
              </div>
            )}

            <input
              type="file"
              accept="image/jpeg,image/png"
              onChange={handleImage}
              className="hidden"
            />
          </label>

          {(localError || error) && (
            <p className="text-red-500 text-sm mt-4">{localError || error}</p>
          )}

          <button
            type="button"
            onClick={Submithandler}
            disabled={!projectName.trim() || !image}
            className="w-full mt-8 bg-[#526B50] text-white py-3 rounded-lg font-medium hover:bg-[#405640] transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Upload size={18} className="inline mr-2" />
            Create Project
          </button>
        </div>
      </div>
    </div>
  );
}

export default CreateProject;
