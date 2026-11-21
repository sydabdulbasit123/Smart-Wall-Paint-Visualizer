import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Upload, ImagePlus } from "lucide-react";
import useproject from "../hooks/useproject";
import LoadingPage from "../components/LoadingPage";

function CreateProject() {
  const navigate = useNavigate();

  const [projectName, setProjectName] = useState("");
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const handleImage = (e) => {
    const file = e.target.files[0];

    if (file) {
      setImagePreview(URL.createObjectURL(file));
    }
    setImage(file);
  };

  const { createprojecthandler, loading, error } = useproject();

  const Submithandler = async () => {
    try {
      const formData = new FormData();

      formData.append("name", projectName);
      formData.append("image", image);

      const response = await createprojecthandler(formData);
      console.log(response);

      navigate("/dashboard");
      setImagePreview(null);
      setProjectName("");
    } catch (error) {
      console.log("Backend Error:", error.response?.data);
    }
  };

  if (loading) {
    return <LoadingPage message="Creating your project..." />;
  }

  return (
    <div className="min-h-screen bg-[#F8F8F5] p-5 md:p-10">
      <div className="max-w-3xl mx-auto">
        <Link
          to="/dashboard"
          className="flex items-center gap-2 text-sm text-gray-500 mb-8"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <h1 className="text-3xl font-semibold text-gray-800">
          Create New Project
        </h1>

        <p className="text-gray-500 mt-2 mb-8">
          Upload your room photo and give your project a name.
        </p>

        <div className="bg-white border rounded-2xl p-6 md:p-8">
          <label className="block text-sm font-medium mb-2">Project Name</label>

          <input
            type="text"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="e.g. My Living Room"
            className="w-full border rounded-lg px-4 py-3 outline-none focus:border-[#526B50]"
          />

          <label className="block text-sm font-medium mt-7 mb-3">
            Upload Room Image
          </label>

          <label className="border-2 border-dashed border-gray-300 rounded-xl min-h-64 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 transition overflow-hidden">
            {image ? (
              <img
                src={imagePreview}
                alt="Room preview"
                className="w-full h-64 object-cover"
              />
            ) : (
              <>
                <ImagePlus size={42} className="text-[#526B50] mb-3" />

                <p className="font-medium text-gray-700">
                  Click to upload an image
                </p>

                <p className="text-xs text-gray-400 mt-2">PNG, JPG or JPEG</p>
              </>
            )}

            <input
              type="file"
              accept="image/*"
              onChange={handleImage}
              className="hidden"
            />
          </label>

          {error && <p className="text-red-500 text-sm mt-4">{error}</p>}

          <button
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
