import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Download, Image as ImageIcon, Palette } from "lucide-react";

import { getOneProject, getVisualizer } from "../services/project.service";

import LoadingPage from "../components/LoadingPage";

function SavedDesign() {
  const { id } = useParams();

  const [project, setProject] = useState(null);
  const [visualizer, setVisualizer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDesign = async () => {
      try {
        setLoading(true);
        setError("");

        const [projectResponse, visualizerResponse] = await Promise.all([
          getOneProject(id),
          getVisualizer(id),
        ]);

        const projectData = projectResponse.project || projectResponse;

        const visualizerData = visualizerResponse.visualizer;

        if (!visualizerData?.painted_image_url) {
          setError("No saved design found for this project.");
          return;
        }

        setProject(projectData);
        setVisualizer(visualizerData);
      } catch (err) {
        console.log("Saved Design Error:", err);

        setError(err.response?.data?.message || "Unable to load saved design.");
      } finally {
        setLoading(false);
      }
    };

    fetchDesign();
  }, [id]);

  const downloadDesign = async () => {
    try {
      const response = await fetch(visualizer.painted_image_url);

      if (!response.ok) {
        throw new Error("Image download failed");
      }

      const blob = await response.blob();
      const imageUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = imageUrl;
      link.download = `${project.name}-painted-design.png`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(imageUrl);
    } catch (err) {
      console.log("Download Error:", err);
      window.open(
        visualizer.painted_image_url,
        "_blank",
        "noopener,noreferrer",
      );
    }
  };

  if (loading) {
    return <LoadingPage message="Loading Saved Design" />;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#F8F8F5] flex flex-col items-center justify-center p-5">
        <ImageIcon size={48} className="text-gray-400 mb-4" />

        <h2 className="text-xl font-semibold text-gray-800">
          Saved Design Not Found
        </h2>

        <p className="text-sm text-gray-500 mt-2 text-center">{error}</p>

        <Link
          to="/allprojects"
          className="mt-6 bg-[#526B50] text-white px-5 py-3 rounded-lg"
        >
          Back to Projects
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F8F5] text-gray-800 p-5 md:p-10">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 mb-8">
          <div>
            <Link
              to="/allprojects"
              className="flex items-center gap-2 text-sm text-gray-500 mb-5 hover:text-[#526B50]"
            >
              <ArrowLeft size={17} />
              Back to Projects
            </Link>

            <h1 className="text-3xl font-semibold">Saved Design</h1>

            <p className="text-sm text-gray-500 mt-2">{project.name}</p>
          </div>

          <button
            onClick={downloadDesign}
            className="flex items-center justify-center gap-2 bg-[#526B50] text-white px-5 py-3 rounded-lg text-sm hover:bg-[#405640] transition"
          >
            <Download size={18} />
            Download Design
          </button>
        </div>

        {/* Painted Image */}
        <div className="bg-white border rounded-2xl overflow-hidden">
          <div className="p-5 border-b">
            <div className="flex items-center gap-2">
              <Palette size={19} className="text-[#526B50]" />
              <h2 className="font-semibold">Latest Painted Design</h2>
            </div>

            <p className="text-xs text-gray-400 mt-1">
              Your most recently saved room design.
            </p>
          </div>

          <img
            src={visualizer.painted_image_url}
            alt="Latest painted room design"
            className="w-full max-h-[650px] object-contain bg-gray-100"
          />

          <div className="p-5 flex flex-wrap items-center gap-5 text-sm text-gray-500">
            <span className="flex items-center gap-2">
              <span
                className="w-5 h-5 rounded-full border"
                style={{
                  backgroundColor: visualizer.colour || "#FFFFFF",
                }}
              />
              Paint: {visualizer.colour}
            </span>

            <span>Opacity: {Math.round((visualizer.opacity ?? 1) * 100)}%</span>
          </div>
        </div>

        {/* Before and After Comparison */}
        <div className="mt-10">
          <h2 className="text-xl font-semibold mb-5">
            Before & After Comparison
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border rounded-2xl overflow-hidden">
              <div className="p-4 border-b">
                <h3 className="font-medium">Before</h3>
              </div>

              <img
                src={project.image_url}
                alt="Original room"
                className="w-full h-72 object-contain bg-gray-100"
              />
            </div>

            <div className="bg-white border rounded-2xl overflow-hidden">
              <div className="p-4 border-b">
                <h3 className="font-medium">After</h3>
              </div>

              <img
                src={visualizer.painted_image_url}
                alt="Painted room"
                className="w-full h-72 object-contain bg-gray-100"
              />
            </div>
          </div>
        </div>

        {/* Open Visualizer */}
        <div className="mt-8 text-center">
          <Link
            to={`/visualizer/${id}`}
            className="inline-flex items-center gap-2 border border-[#526B50] text-[#526B50] px-6 py-3 rounded-lg text-sm font-medium hover:bg-[#526B50] hover:text-white transition"
          >
            <Palette size={17} />
            Edit Design Again
          </Link>
        </div>
      </div>
    </div>
  );
}

export default SavedDesign;
