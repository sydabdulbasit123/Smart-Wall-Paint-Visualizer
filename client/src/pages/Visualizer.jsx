import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { getOneProject } from "../services/project.service";
import LoadingPage from "../components/LoadingPage";

const MAX_HISTORY = 20;

function Visualizer() {
  const { id } = useParams();

  const canvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef(null);

  const [history, setHistory] = useState([]);
  const [brushColor, setBrushColor] = useState("#ff0000");
  const [brushSize, setBrushSize] = useState(5);
  const [brushOpacity, setBrushOpacity] = useState(1);
  const [project, setProject] = useState(null);
  const [loadError, setLoadError] = useState("");

  // Fetch Project
  useEffect(() => {
    const fetchProject = async () => {
      try {
        const response = await getOneProject(id);
        setProject(response.project);
      } catch (error) {
        console.log(error);
        setLoadError("Project load nahi ho saka.");
      }
    };

    fetchProject();
  }, [id]);

  // Load Room Image
  useEffect(() => {
    if (!project?.image_url) return;

    const img = new Image();
    // Cross-origin image par canvas tainted na ho, isliye zaroori hai
    img.crossOrigin = "anonymous";

    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;

      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);

      setHistory([]);
    };

    img.onerror = () => {
      setLoadError("Room image load nahi ho saka.");
    };

    img.src = project.image_url;
  }, [project]);

  // Canvas ke andar pointer ki position (canvas ke actual pixels mein)
  const getPos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();

    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  // Start Drawing
  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    // Stroke shuru hone se pehle ki state save karo
    const snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setHistory((prev) => [...prev.slice(-(MAX_HISTORY - 1)), snapshot]);

    canvas.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;

    const pos = getPos(e);
    lastPointRef.current = pos;

    // Sirf click karne par dot
    ctx.globalAlpha = brushOpacity;
    ctx.fillStyle = brushColor;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, brushSize, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  };

  // Draw
  const draw = (e) => {
    if (!isDrawingRef.current || !lastPointRef.current) return;

    const ctx = canvasRef.current.getContext("2d");
    const pos = getPos(e);
    const last = lastPointRef.current;

    ctx.strokeStyle = brushColor;
    ctx.lineWidth = brushSize * 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalAlpha = brushOpacity;

    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();

    ctx.globalAlpha = 1;
    lastPointRef.current = pos;
  };

  // Stop Drawing
  const stopDrawing = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  // Undo
  const undoDrawing = () => {
    if (history.length === 0) return;

    const ctx = canvasRef.current.getContext("2d");
    const previous = history[history.length - 1];

    ctx.putImageData(previous, 0, 0);
    setHistory((prev) => prev.slice(0, -1));
  };

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#F8F8F5] p-6 flex items-center justify-center">
        <p className="text-red-500 text-sm">{loadError}</p>
      </div>
    );
  }

  if (!project) {
    return <LoadingPage message="Loading Room..." />;
  }

  return (
    <div className="min-h-screen bg-[#F8F8F5] p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">{project.name} - Visualizer</h1>

        {/* Brush Controls */}
        <div className="flex flex-wrap items-center gap-6 mb-6 p-4 bg-white rounded-xl shadow-sm">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">Brush Color</label>
            <input
              type="color"
              value={brushColor}
              onChange={(e) => setBrushColor(e.target.value)}
              className="h-9 w-14 cursor-pointer rounded border"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">Brush Size: {brushSize}</label>
            <input
              type="range"
              min="1"
              max="50"
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">
              Opacity: {Math.round(brushOpacity * 100)}%
            </label>
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.1"
              value={brushOpacity}
              onChange={(e) => setBrushOpacity(Number(e.target.value))}
            />
          </div>

          <button
            type="button"
            onClick={undoDrawing}
            disabled={history.length === 0}
            className="px-4 py-2 bg-[#526B50] text-white rounded-lg transition hover:bg-[#405640] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Undo
          </button>
        </div>

        {/* Canvas */}
        <canvas
          ref={canvasRef}
          onPointerDown={startDrawing}
          onPointerMove={draw}
          onPointerUp={stopDrawing}
          onPointerCancel={stopDrawing}
          onPointerLeave={stopDrawing}
          className="block max-w-full h-auto mx-auto rounded-xl border border-gray-200 touch-none cursor-crosshair"
        />
      </div>
    </div>
  );
}

export default Visualizer;