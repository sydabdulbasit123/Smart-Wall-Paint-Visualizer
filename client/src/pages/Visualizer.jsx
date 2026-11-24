import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  getOneProject,
  saveVisualizer,
  getVisualizer,
} from "../services/project.service";
import LoadingPage from "../components/LoadingPage";
import { loadOpenCV } from "../utils/loadOpenCV";

const THRESHOLD = 15;
const HIGHLIGHT_OPACITY = 0.4;

const COLOR_PRESETS = [
  { name: "Pure White", hex: "#F5F5F0" },
  { name: "Ivory", hex: "#FFFFF0" },
  { name: "Cream", hex: "#FFFDD0" },
  { name: "Beige", hex: "#D8C3A5" },
  { name: "Sand", hex: "#C2B280" },
  { name: "Light Grey", hex: "#D3D3D3" },
  { name: "Charcoal", hex: "#36454F" },
  { name: "Sage Green", hex: "#9CAF88" },
  { name: "Olive Green", hex: "#808000" },
  { name: "Forest Green", hex: "#355E3B" },
  { name: "Sky Blue", hex: "#87CEEB" },
  { name: "Navy Blue", hex: "#243B55" },
  { name: "Dusty Pink", hex: "#DCAE96" },
  { name: "Terracotta", hex: "#C76B4A" },
  { name: "Lavender", hex: "#B4A7D6" },
  { name: "Chocolate", hex: "#7B4B2A" },
];

function hexToRgb(hex) {
  const value = hex.replace("#", "");

  return {
    r: parseInt(value.substring(0, 2), 16),
    g: parseInt(value.substring(2, 4), 16),
    b: parseInt(value.substring(4, 6), 16),
  };
}

function Visualizer() {
  const { id } = useParams();
  const navigate = useNavigate();

  // Canvas references
  const canvasRef = useRef(null);
  const drawingCanvasRef = useRef(null);
  const sourceCanvasRef = useRef(null);
  const originalImageDataRef = useRef(null);
  const baseImageDataRef = useRef(null);

  const selectionMaskRef = useRef(null);
  const lastPointRef = useRef(null);

  // Project states
  const [project, setProject] = useState(null);
  const [loadError, setLoadError] = useState("");

  // Selection states
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [isSelecting, setIsSelecting] = useState(false);

  // Paint states
  const [paintColor, setPaintColor] = useState("#526B50");
  const [appliedColor, setAppliedColor] = useState(null);

  // Tools
  const [activeTool, setActiveTool] = useState("select");
  const [brushSize, setBrushSize] = useState(20);
  const [isDrawing, setIsDrawing] = useState(false);

  // Other states
  const [showOriginal, setShowOriginal] = useState(false);

  // STEP 1: Fetch Project
  useEffect(() => {
    const fetchProject = async () => {
      try {
        const response = await getOneProject(id);
        setProject(response.project);
      } catch (error) {
        console.error("Project loading failed:", error);
        setLoadError("Project load nahi ho saka.");
      }
    };

    fetchProject();
  }, [id]);

  // STEP 2: Load Room Image
  useEffect(() => {
    if (!project?.image_url) return;

    let cancelled = false;

    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = async () => {
      const canvas = canvasRef.current;
      const drawingCanvas = drawingCanvasRef.current;

      if (!canvas || !drawingCanvas || cancelled) return;

      const width = img.naturalWidth;
      const height = img.naturalHeight;

      canvas.width = width;
      canvas.height = height;

      drawingCanvas.width = width;
      drawingCanvas.height = height;

      const sourceCanvas = document.createElement("canvas");
      sourceCanvas.width = width;
      sourceCanvas.height = height;

      const sourceCtx = sourceCanvas.getContext("2d", {
        willReadFrequently: true,
      });

      sourceCtx.drawImage(img, 0, 0);

      const originalImageData = sourceCtx.getImageData(0, 0, width, height);

      sourceCanvasRef.current = sourceCanvas;
      originalImageDataRef.current = originalImageData;

      // Default base image = original room
      baseImageDataRef.current = originalImageData;

      canvas.getContext("2d").putImageData(originalImageData, 0, 0);

      // Restore latest saved design if available
      try {
        const visualizerResponse = await getVisualizer(project._id);

        const savedVisualizer = visualizerResponse.visualizer;
        const savedImageUrl = savedVisualizer?.painted_image_url;

        if (savedImageUrl && !cancelled) {
          const savedImg = new Image();
          savedImg.crossOrigin = "anonymous";

          await new Promise((resolve, reject) => {
            savedImg.onload = resolve;
            savedImg.onerror = reject;
            savedImg.src = savedImageUrl;
          });

          if (cancelled) return;

          const savedCanvas = document.createElement("canvas");
          savedCanvas.width = width;
          savedCanvas.height = height;

          const savedCtx = savedCanvas.getContext("2d", {
            willReadFrequently: true,
          });

          savedCtx.drawImage(savedImg, 0, 0, width, height);

          const savedImageData = savedCtx.getImageData(0, 0, width, height);

          // Preserve saved design as the new base
          baseImageDataRef.current = savedImageData;

          // Display saved design
          canvas.getContext("2d").putImageData(savedImageData, 0, 0);

          // Restore last used paint color
          if (savedVisualizer.colour) {
            setPaintColor(savedVisualizer.colour);
          }

          console.log("Latest saved design restored!");
        }
      } catch (error) {
        console.log("No saved design found. Loading original image.", error);
      }

      drawingCanvas.getContext("2d").clearRect(0, 0, width, height);

      setSelectedRegion(null);
      setAppliedColor(null);
      setShowOriginal(false);

      try {
        const cv = await loadOpenCV();

        if (cancelled) return;

        if (selectionMaskRef.current) {
          selectionMaskRef.current.delete();
        }

        selectionMaskRef.current = cv.Mat.zeros(
          height + 2,
          width + 2,
          cv.CV_8UC1,
        );

        console.log("OpenCV Ready!");
        console.log("Selection Mask Ready!");
      } catch (error) {
        console.error("OpenCV loading failed:", error);

        if (!cancelled) {
          setLoadError("OpenCV load nahi ho saka.");
        }
      }
    };

    img.onerror = () => {
      if (!cancelled) {
        setLoadError("Room image load nahi ho saka.");
      }
    };

    img.src = project.image_url;

    return () => {
      cancelled = true;
      img.onload = null;
      img.onerror = null;

      if (selectionMaskRef.current) {
        selectionMaskRef.current.delete();
        selectionMaskRef.current = null;
      }
    };
  }, [project]);

  // STEP 3: Get Canvas Position
  const getPos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();

    return {
      x: Math.floor((e.clientX - rect.left) * (canvas.width / rect.width)),
      y: Math.floor((e.clientY - rect.top) * (canvas.height / rect.height)),
    };
  };

  // STEP 4: Render Selected Regions
  const highlightRegion = (mask, width, height, color = null) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const originalImageData = originalImageDataRef.current;

    const baseImageData = baseImageDataRef.current || originalImageData;

    const highlightedImage = new ImageData(
      new Uint8ClampedArray(baseImageData.data),
      width,
      height,
    );

    const maskData = mask.data;
    const maskWidth = mask.cols;

    let selectedPixels = 0;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const maskIndex = (y + 1) * maskWidth + (x + 1);

        if (maskData[maskIndex] > 0) {
          selectedPixels++;

          const imageIndex = (y * width + x) * 4;

          const red = originalImageData.data[imageIndex];
          const green = originalImageData.data[imageIndex + 1];
          const blue = originalImageData.data[imageIndex + 2];

          if (color) {
            const brightness =
              (0.299 * red + 0.587 * green + 0.114 * blue) / 255;

            const factor = 0.35 + brightness * 0.65;

            highlightedImage.data[imageIndex] = Math.min(255, color.r * factor);

            highlightedImage.data[imageIndex + 1] = Math.min(
              255,
              color.g * factor,
            );

            highlightedImage.data[imageIndex + 2] = Math.min(
              255,
              color.b * factor,
            );
          } else {
            highlightedImage.data[imageIndex] = red * (1 - HIGHLIGHT_OPACITY);

            highlightedImage.data[imageIndex + 1] =
              green * (1 - HIGHLIGHT_OPACITY);

            highlightedImage.data[imageIndex + 2] =
              blue * (1 - HIGHLIGHT_OPACITY) + 255 * HIGHLIGHT_OPACITY;
          }
        }
      }
    }

    ctx.putImageData(highlightedImage, 0, 0);

    return selectedPixels;
  };

  // STEP 5: Get Current Selection Color
  const renderCurrentSelection = () => {
    const mask = selectionMaskRef.current;
    const canvas = canvasRef.current;

    if (!mask || !canvas) return 0;

    const color = appliedColor ? hexToRgb(appliedColor) : null;

    return highlightRegion(mask, canvas.width, canvas.height, color);
  };

  // STEP 6: Count Selected Pixels
  const countSelectedPixels = () => {
    const mask = selectionMaskRef.current;

    if (!mask) return 0;

    let count = 0;
    const width = mask.cols - 2;
    const height = mask.rows - 2;

    for (let y = 1; y <= height; y++) {
      for (let x = 1; x <= width; x++) {
        if (mask.data[y * mask.cols + x] > 0) {
          count++;
        }
      }
    }

    return count;
  };

  // STEP 7: OpenCV Click Selection
  const selectRegion = async (e) => {
    const canvas = canvasRef.current;
    const sourceCanvas = sourceCanvasRef.current;

    if (!canvas || !sourceCanvas || isSelecting || !selectionMaskRef.current) {
      return;
    }

    const pos = getPos(e);

    if (
      pos.x < 0 ||
      pos.y < 0 ||
      pos.x >= canvas.width ||
      pos.y >= canvas.height
    ) {
      return;
    }

    setIsSelecting(true);

    let src;
    let rgb;
    let mask;
    let combinedMask;

    try {
      const cv = await loadOpenCV();

      src = cv.imread(sourceCanvas);
      rgb = new cv.Mat();

      cv.cvtColor(src, rgb, cv.COLOR_RGBA2RGB);

      mask = cv.Mat.zeros(rgb.rows + 2, rgb.cols + 2, cv.CV_8UC1);

      const seedPoint = new cv.Point(pos.x, pos.y);
      const rect = new cv.Rect();

      const loDiff = new cv.Scalar(THRESHOLD, THRESHOLD, THRESHOLD);

      const upDiff = new cv.Scalar(THRESHOLD, THRESHOLD, THRESHOLD);

      const flags = 4 | (255 << 8) | (1 << 16) | (1 << 17);

      cv.floodFill(
        rgb,
        mask,
        seedPoint,
        new cv.Scalar(0, 0, 255),
        rect,
        loDiff,
        upDiff,
        flags,
      );

      combinedMask = new cv.Mat();

      cv.bitwise_or(selectionMaskRef.current, mask, combinedMask);

      combinedMask.copyTo(selectionMaskRef.current);

      setAppliedColor(null);

      const selectedPixels = highlightRegion(
        selectionMaskRef.current,
        rgb.cols,
        rgb.rows,
        null,
      );

      setSelectedRegion((prev) => ({
        x: pos.x,
        y: pos.y,
        area: selectedPixels,
        clicks: (prev?.clicks ?? 0) + 1,
      }));

      console.log("Region Added:", selectedPixels);
    } catch (error) {
      console.error("Flood Fill failed:", error);
    } finally {
      if (src) src.delete();
      if (rgb) rgb.delete();
      if (mask) mask.delete();
      if (combinedMask) combinedMask.delete();

      setIsSelecting(false);
    }
  };

  // STEP 8: Start Pencil / Eraser Selection
  const startDrawing = (e) => {
    if (showOriginal || isSelecting) return;

    const drawingCanvas = drawingCanvasRef.current;

    if (!drawingCanvas || !selectionMaskRef.current) return;

    const pos = getPos(e);
    const ctx = drawingCanvas.getContext("2d");

    ctx.globalCompositeOperation = "source-over";
    ctx.lineWidth = brushSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Blue preview = Pencil selection
    // Red preview = Eraser selection
    ctx.strokeStyle =
      activeTool === "pencil"
        ? "rgba(0, 110, 255, 0.8)"
        : "rgba(255, 60, 60, 0.8)";

    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.lineTo(pos.x + 0.01, pos.y + 0.01);
    ctx.stroke();

    lastPointRef.current = pos;

    setIsDrawing(true);

    e.currentTarget.setPointerCapture(e.pointerId);
  };

  // STEP 9: Draw Selection Brush
  const draw = (e) => {
    if (!lastPointRef.current || showOriginal) return;

    const drawingCanvas = drawingCanvasRef.current;

    if (!drawingCanvas) return;

    const pos = getPos(e);
    const ctx = drawingCanvas.getContext("2d");

    ctx.globalCompositeOperation = "source-over";
    ctx.lineWidth = brushSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.strokeStyle =
      activeTool === "pencil"
        ? "rgba(0, 110, 255, 0.8)"
        : "rgba(255, 60, 60, 0.8)";

    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();

    lastPointRef.current = pos;
  };

  // STEP 10: Apply Pencil / Eraser Stroke to OpenCV Mask
  const finishDrawing = (e) => {
    const drawingCanvas = drawingCanvasRef.current;
    const selectionMask = selectionMaskRef.current;

    if (!lastPointRef.current || !drawingCanvas || !selectionMask) {
      lastPointRef.current = null;
      setIsDrawing(false);
      return;
    }

    const ctx = drawingCanvas.getContext("2d");
    const width = drawingCanvas.width;
    const height = drawingCanvas.height;

    const strokeData = ctx.getImageData(0, 0, width, height);
    const maskData = selectionMask.data;
    const maskWidth = selectionMask.cols;

    // Pencil adds pixels; Eraser removes pixels.
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const imageIndex = (y * width + x) * 4;
        const maskIndex = (y + 1) * maskWidth + (x + 1);

        if (strokeData.data[imageIndex + 3] > 0) {
          if (activeTool === "pencil") {
            maskData[maskIndex] = 255;
          } else if (activeTool === "eraser") {
            maskData[maskIndex] = 0;
          }
        }
      }
    }

    // Remove temporary brush preview
    ctx.clearRect(0, 0, width, height);

    lastPointRef.current = null;
    setIsDrawing(false);

    const selectedPixels = renderCurrentSelection();

    if (selectedPixels > 0) {
      setSelectedRegion((prev) => ({
        x: prev?.x ?? 0,
        y: prev?.y ?? 0,
        area: selectedPixels,
        clicks: prev?.clicks ?? 0,
      }));
    } else {
      setSelectedRegion(null);
      setAppliedColor(null);
    }

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  // STEP 11: Handle Pointer Events
  const handlePointerDown = (e) => {
    if (showOriginal) return;

    if (activeTool === "select") {
      selectRegion(e);
    } else {
      startDrawing(e);
    }
  };

  // STEP 12: Apply Wall Color
  const applyColor = () => {
    const selectionMask = selectionMaskRef.current;

    if (!selectionMask || !selectedRegion || showOriginal) return;

    const selectedPixels = countSelectedPixels();

    if (selectedPixels === 0) return;

    const color = hexToRgb(paintColor);

    highlightRegion(
      selectionMask,
      canvasRef.current.width,
      canvasRef.current.height,
      color,
    );

    // Preserve newly painted result
    baseImageDataRef.current = canvasRef.current
      .getContext("2d")
      .getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);

    setAppliedColor(paintColor);

    console.log("Paint Applied:", paintColor);
  };

  // STEP 13: Save Design
  const saveDesign = async () => {
    const canvas = canvasRef.current;

    if (!canvas || !appliedColor || showOriginal) {
      alert("Please select a region and apply a color first.");
      return;
    }

    try {
      const blob = await new Promise((resolve) => {
        canvas.toBlob(resolve, "image/png");
      });

      if (!blob) {
        throw new Error("Image creation failed");
      }

      const formData = new FormData();

      formData.append("image", blob, "painted-room.png");
      formData.append("colour", appliedColor);
      formData.append("opacity", "1");

      const response = await saveVisualizer(id, formData);

      console.log("Saved:", response);

      alert("Design saved successfully!");
    } catch (error) {
      console.error("Save design error:", error);
      alert("Design save nahi ho saka.");
    }
  };

  // STEP 14: Before / After Comparison
  useEffect(() => {
    const canvas = canvasRef.current;
    const originalImageData = originalImageDataRef.current;

    if (!canvas || !originalImageData) return;

    const ctx = canvas.getContext("2d");

    if (showOriginal) {
      ctx.putImageData(originalImageData, 0, 0);
    } else if (selectedRegion) {
      renderCurrentSelection();
    } else {
      ctx.putImageData(baseImageDataRef.current || originalImageData, 0, 0);
    }
  }, [showOriginal]);

  // STEP 15: Clear Selection
  const clearSelection = () => {
    const canvas = canvasRef.current;
    const originalImageData = originalImageDataRef.current;
    const selectionMask = selectionMaskRef.current;
    const drawingCanvas = drawingCanvasRef.current;

    if (!canvas || !originalImageData) return;

    canvas
      .getContext("2d")
      .putImageData(baseImageDataRef.current || originalImageData, 0, 0);
    if (selectionMask) {
      selectionMask.data.fill(0);
    }

    if (drawingCanvas) {
      drawingCanvas
        .getContext("2d")
        .clearRect(0, 0, drawingCanvas.width, drawingCanvas.height);
    }

    setSelectedRegion(null);
    setAppliedColor(null);
    setIsDrawing(false);

    lastPointRef.current = null;

    console.log("All selections cleared!");
  };

  // STEP 16: Error UI
  if (loadError) {
    return (
      <div className="min-h-screen bg-[#F8F8F5] p-6 flex items-center justify-center">
        <p className="text-red-500 text-sm">{loadError}</p>
      </div>
    );
  }

  // STEP 17: Loading UI
  if (!project) {
    return <LoadingPage message="Loading Room..." />;
  }

  // STEP 18: Visualizer UI
  return (
    <div className="min-h-screen bg-[#F8F8F5] p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <button
              type="button"
              onClick={() => navigate("/allprojects")}
              className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-[#526B50] hover:text-[#354735] transition"
            >
              <span className="text-lg">←</span>
              All Projects
            </button>

            <h1 className="text-2xl font-bold">{project.name} - Visualizer</h1>

            <p className="text-sm text-gray-500 mt-1">
              Select walls using Click or Pencil, then apply color.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Color Picker */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700">
                Paint Color
              </label>

              <input
                type="color"
                value={paintColor}
                onChange={(e) => setPaintColor(e.target.value)}
                className="w-12 h-10 cursor-pointer rounded border-0"
              />
            </div>

            {/* Apply Color */}
            <button
              type="button"
              onClick={applyColor}
              disabled={!selectedRegion || isSelecting || showOriginal}
              className="px-4 py-2 bg-[#526B50] text-white rounded-lg disabled:opacity-40"
            >
              Apply Color
            </button>

            {/* Save Design */}
            <button
              type="button"
              onClick={saveDesign}
              disabled={!appliedColor || isSelecting || showOriginal}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-40"
            >
              Save Design
            </button>

            {/* Clear Selection */}
            <button
              type="button"
              onClick={clearSelection}
              disabled={!selectedRegion || isSelecting}
              className="px-4 py-2 bg-gray-700 text-white rounded-lg disabled:opacity-40"
            >
              Clear Selection
            </button>
          </div>
        </div>

        {/* Selection Tools */}
        <div className="mb-5 p-4 bg-white rounded-xl shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-3">Selection Tools</h2>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTool("select")}
              className={`px-4 py-2 rounded-lg border ${
                activeTool === "select"
                  ? "bg-[#526B50] text-white"
                  : "bg-white text-gray-700"
              }`}
            >
              Click Select
            </button>

            <button
              type="button"
              onClick={() => setActiveTool("pencil")}
              className={`px-4 py-2 rounded-lg border ${
                activeTool === "pencil"
                  ? "bg-[#526B50] text-white"
                  : "bg-white text-gray-700"
              }`}
            >
              ✏️ Pencil Select
            </button>

            <button
              type="button"
              onClick={() => setActiveTool("eraser")}
              className={`px-4 py-2 rounded-lg border ${
                activeTool === "eraser"
                  ? "bg-[#526B50] text-white"
                  : "bg-white text-gray-700"
              }`}
            >
              Eraser
            </button>

            <div className="flex items-center gap-3 ml-2">
              <label className="text-sm text-gray-700">
                Brush Size: {brushSize}px
              </label>

              <input
                type="range"
                min="1"
                max="100"
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="w-32 cursor-pointer"
              />
            </div>
          </div>

          <p className="text-xs text-gray-500 mt-3">
            Pencil adds to your selection. Eraser removes only the brushed part
            of your selection.
          </p>
        </div>

        {/* Color Palette */}
        <div className="mb-5 p-4 bg-white rounded-xl shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-3">
            Choose Paint Color
          </h2>

          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
            {COLOR_PRESETS.map((color) => (
              <button
                key={color.hex}
                type="button"
                onClick={() => setPaintColor(color.hex)}
                className={`flex flex-col items-center gap-2 p-2 rounded-lg border-2 transition ${
                  paintColor === color.hex
                    ? "border-[#526B50] bg-green-50"
                    : "border-transparent hover:border-gray-300"
                }`}
              >
                <span
                  className="w-10 h-10 rounded-full border border-gray-200"
                  style={{ backgroundColor: color.hex }}
                />

                <span className="text-xs text-gray-600 text-center">
                  {color.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Selection Status */}
        <div className="mb-5 p-4 bg-white rounded-xl shadow-sm">
          {isSelecting ? (
            <p className="text-sm text-[#526B50]">Selecting region...</p>
          ) : selectedRegion ? (
            <div className="text-sm text-green-700">
              <p className="font-semibold">Regions Selected Successfully!</p>

              <p className="mt-1">
                Total selected pixels: {selectedRegion.area.toLocaleString()}
              </p>

              <p>Selection clicks: {selectedRegion.clicks}</p>

              {appliedColor && (
                <p className="mt-2 font-semibold">
                  Paint applied: {appliedColor}
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-600">
              Choose Click Select or Pencil Select to select a wall.
            </p>
          )}
        </div>

        {/* Before / After */}
        <button
          type="button"
          onClick={() => setShowOriginal((prev) => !prev)}
          className="px-4 py-2 mb-3 rounded-lg bg-gray-800 text-white hover:bg-gray-700"
        >
          {showOriginal ? "Show Painted Result" : "Show Original"}
        </button>

        {/* Room Canvas */}
        <div className="bg-white rounded-xl shadow-sm p-3">
          <div className="relative w-fit max-w-full mx-auto">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={draw}
              onPointerUp={finishDrawing}
              onPointerCancel={finishDrawing}
              className={`block max-w-full max-h-[75vh] w-auto h-auto rounded-lg touch-none ${
                activeTool === "select"
                  ? "cursor-crosshair"
                  : activeTool === "eraser"
                    ? "cursor-cell"
                    : "cursor-crosshair"
              }`}
            />

            {/* Temporary Brush Preview */}
            <canvas
              ref={drawingCanvasRef}
              className={`absolute inset-0 w-full h-full pointer-events-none rounded-lg ${
                showOriginal ? "hidden" : ""
              }`}
            />
          </div>
        </div>

        <p className="text-xs text-gray-400 text-center mt-3">
          Click Select: Click a wall | Pencil Select: Draw to add selection |
          Eraser: Remove selected area
        </p>
      </div>
    </div>
  );
}

export default Visualizer;
