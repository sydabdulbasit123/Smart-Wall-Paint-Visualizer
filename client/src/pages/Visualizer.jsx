import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Download, HelpCircle, Heart, SplitSquareHorizontal } from "lucide-react";
import { getOneProject } from "../services/project.service";
import { createDesign, getDesigns } from "../services/design.service";
import { getColours, getPatterns } from "../services/catalog.service";
import {
  getFavourites,
  addFavouriteColour,
  removeFavouriteColour,
} from "../services/user.service";
import { getPublicSettings } from "../services/meta.service";
import { COLOR_PRESETS } from "../data/colors";
import { createMask, clearMask, computeEdgeMap, floodFillMask } from "../utils/floodFill";
import ThemeToggle from "../components/ThemeToggle";

const DEFAULT_TOLERANCE = 18;
const HIGHLIGHT_OPACITY = 0.4;
const MAX_SIZE = 1600;
const MAX_HISTORY = 5;
const CLOSE_DISTANCE = 14;
const FINISHES = ["matte", "satin", "glossy"];
const DEFAULT_DISCLAIMER =
  "This is a preview. Final colours may look different because of room lighting, screen calibration and wall texture.";

const hexToRgb = (hex) => {
  const clean = hex.replace("#", "");
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
};

const loadImage = (url) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });

const decimate = (points, max = 200) => {
  if (points.length <= max) return points;
  const step = points.length / max;
  return Array.from({ length: max }, (_, i) => points[Math.floor(i * step)]);
};

const btn =
  "px-3.5 py-2 rounded-lg text-sm border border-gray-200 dark:border-gray-700 transition disabled:opacity-50 disabled:cursor-not-allowed";
const toolBtn = (active) =>
  `px-3 py-2 rounded-lg text-sm border transition ${
    active
      ? "bg-[#526B50] text-white border-[#526B50]"
      : "bg-white dark:bg-[#111411] text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700"
  }`;

function Visualizer() {
  const { id } = useParams();
  const navigate = useNavigate();

  const canvasRef = useRef(null);
  const drawingCanvasRef = useRef(null);
  const originalImageDataRef = useRef(null);
  const baseImageDataRef = useRef(null);
  const edgeMapRef = useRef(null);
  const selectionMaskRef = useRef(null);
  const lastPointRef = useRef(null);
  const strokeRef = useRef(null);
  const polyRef = useRef([]);
  const selectionLogRef = useRef([]);
  const lastPaintRef = useRef(null);
  const historyRef = useRef([]);
  const patternImageCache = useRef(new Map());

  const [project, setProject] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [imageReady, setImageReady] = useState(false);

  const [colours, setColours] = useState([]);
  const [patterns, setPatterns] = useState([]);
  const [favourites, setFavourites] = useState([]);
  const [designs, setDesigns] = useState([]);
  const [disclaimer, setDisclaimer] = useState(DEFAULT_DISCLAIMER);
  const [search, setSearch] = useState("");

  const [selectedRegion, setSelectedRegion] = useState(null);
  const [isApplied, setIsApplied] = useState(false);
  const [layers, setLayers] = useState([]);
  const [dirty, setDirty] = useState(false);
  const [historyCount, setHistoryCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [splitCompare, setSplitCompare] = useState(false);
  const [splitPos, setSplitPos] = useState(50);

  const [activeTool, setActiveTool] = useState("select");
  const [tolerance, setTolerance] = useState(DEFAULT_TOLERANCE);
  const [brushSize, setBrushSize] = useState(24);
  const [polyCount, setPolyCount] = useState(0);

  const [paintMode, setPaintMode] = useState("colour");
  const [paintColor, setPaintColor] = useState("#C2B280");
  const [selectedPattern, setSelectedPattern] = useState(null);
  const [finish, setFinish] = useState("matte");
  const [opacity, setOpacity] = useState(100);
  const [brightness, setBrightness] = useState(0);

  const palette = colours.length ? colours : COLOR_PRESETS;
  const query = search.trim().toLowerCase();
  const visiblePalette = palette.filter(
    (c) => c.name.toLowerCase().includes(query) || c.hex.toLowerCase().includes(query),
  );
  const currentColourMeta = palette.find((c) => c.hex.toLowerCase() === paintColor.toLowerCase());
  const allowedFinishes = currentColourMeta?.finishes?.length ? currentColourMeta.finishes : FINISHES;
  const effectiveFinish = allowedFinishes.includes(finish) ? finish : allowedFinishes[0];
  const isFavourite = favourites.includes(paintColor.toUpperCase());
  const rgbObj = hexToRgb(paintColor);

  // ---------- data loading ----------
  useEffect(() => {
    getOneProject(id)
      .then((res) => setProject(res.project))
      .catch((err) => setLoadError(err.response?.data?.message || "Could not load this project."));
  }, [id]);

  useEffect(() => {
    Promise.allSettled([getColours(), getPatterns(), getFavourites(), getPublicSettings()]).then(
      ([c, p, f, s]) => {
        if (c.status === "fulfilled") setColours(c.value.colours || []);
        if (p.status === "fulfilled") setPatterns(p.value.patterns || []);
        if (f.status === "fulfilled") setFavourites(f.value.favourites?.colours ?? []);
        if (s.status === "fulfilled" && s.value.settings?.disclaimer) {
          setDisclaimer(s.value.settings.disclaimer);
        }
      },
    );
  }, []);

  const loadDesignAsBase = async (url) => {
    const canvas = canvasRef.current;
    const { width, height } = canvas;
    const img = await loadImage(url);
    const temp = document.createElement("canvas");
    temp.width = width;
    temp.height = height;
    const tempCtx = temp.getContext("2d", { willReadFrequently: true });
    tempCtx.drawImage(img, 0, 0, width, height);
    const data = tempCtx.getImageData(0, 0, width, height);
    baseImageDataRef.current = data;
    canvas.getContext("2d").putImageData(data, 0, 0);
  };

  useEffect(() => {
    if (!project) return undefined;
    let cancelled = false;

    const init = async () => {
      try {
        const img = await loadImage(project.image_url);
        if (cancelled) return;

        // Large phone photos are scaled down: faster painting and smaller saved files
        const scale = Math.min(1, MAX_SIZE / Math.max(img.naturalWidth, img.naturalHeight));
        const width = Math.round(img.naturalWidth * scale);
        const height = Math.round(img.naturalHeight * scale);

        const canvas = canvasRef.current;
        const drawing = drawingCanvasRef.current;
        canvas.width = drawing.width = width;
        canvas.height = drawing.height = height;

        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, width, height);
        const data = ctx.getImageData(0, 0, width, height);

        originalImageDataRef.current = data;
        baseImageDataRef.current = data;
        edgeMapRef.current = computeEdgeMap(data);
        selectionMaskRef.current = createMask(width, height);
        setImageReady(true);

        try {
          const res = await getDesigns(project._id);
          if (cancelled) return;
          setDesigns(res.designs);

          const latest = res.designs[0];
          if (latest) {
            await loadDesignAsBase(latest.painted_image_url);
            if (cancelled) return;
            setLayers(latest.layers || []);
            const firstColour = latest.layers?.find((l) => l.hex);
            if (firstColour) setPaintColor(firstColour.hex);
          }
        } catch (error) {
          console.log("Could not restore the latest design:", error);
        }
      } catch (error) {
        console.log(error);
        if (!cancelled) setLoadError("Could not load the room image.");
      }
    };

    init();
    return () => {
      cancelled = true;
    };
  }, [project]);

  // ---------- rendering ----------
  const highlightRegion = useCallback((mask, width, height, paint = null) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const original = originalImageDataRef.current;
    const base = baseImageDataRef.current || original;
    const out = new ImageData(new Uint8ClampedArray(base.data), width, height);

    const maskData = mask.data;
    const maskWidth = mask.cols;
    const op = paint ? paint.opacity : 0;
    const bright = paint ? 1 + paint.brightness / 100 : 1;
    let selected = 0;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (maskData[(y + 1) * maskWidth + (x + 1)] === 0) continue;
        selected++;

        const i = (y * width + x) * 4;
        const r = original.data[i];
        const g = original.data[i + 1];
        const b = original.data[i + 2];

        if (!paint) {
          out.data[i] = r * (1 - HIGHLIGHT_OPACITY);
          out.data[i + 1] = g * (1 - HIGHLIGHT_OPACITY);
          out.data[i + 2] = b * (1 - HIGHLIGHT_OPACITY) + 255 * HIGHLIGHT_OPACITY;
          continue;
        }

        // Keep the wall's own light and shadow so the paint looks real
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        let pr;
        let pg;
        let pb;

        if (paint.type === "pattern") {
          const shade = (0.45 + 0.55 * lum) * bright;
          pr = paint.data.data[i] * shade;
          pg = paint.data.data[i + 1] * shade;
          pb = paint.data.data[i + 2] * shade;
        } else {
          const factor = (0.35 + lum * 0.65) * bright;
          pr = paint.rgb.r * factor;
          pg = paint.rgb.g * factor;
          pb = paint.rgb.b * factor;

          if (paint.finish !== "matte" && lum > 0.7) {
            const gloss = ((lum - 0.7) / 0.3) * (paint.finish === "glossy" ? 0.5 : 0.25);
            pr += (255 - pr) * gloss;
            pg += (255 - pg) * gloss;
            pb += (255 - pb) * gloss;
          }
        }

        out.data[i] = r * (1 - op) + pr * op;
        out.data[i + 1] = g * (1 - op) + pg * op;
        out.data[i + 2] = b * (1 - op) + pb * op;
      }
    }

    ctx.putImageData(out, 0, 0);
    return selected;
  }, []);

  const renderCurrentSelection = useCallback(() => {
    const mask = selectionMaskRef.current;
    const canvas = canvasRef.current;
    if (!mask || !canvas) return 0;
    return highlightRegion(mask, canvas.width, canvas.height, lastPaintRef.current);
  }, [highlightRegion]);

  // Render canvas when toggling Compare Original or Split Compare
  useEffect(() => {
    const canvas = canvasRef.current;
    const original = originalImageDataRef.current;
    if (!canvas || !original) return;

    const ctx = canvas.getContext("2d");

    if (showOriginal) {
      ctx.putImageData(original, 0, 0);
      return;
    }

    if (splitCompare) {
      const base = baseImageDataRef.current || original;
      const { width, height } = canvas;
      const splitX = Math.round((width * splitPos) / 100);
      const out = new ImageData(new Uint8ClampedArray(base.data), width, height);

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < splitX; x++) {
          const i = (y * width + x) * 4;
          out.data[i] = original.data[i];
          out.data[i + 1] = original.data[i + 1];
          out.data[i + 2] = original.data[i + 2];
        }
      }
      ctx.putImageData(out, 0, 0);
      ctx.save();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = Math.max(2, Math.round(width / 400));
      ctx.beginPath();
      ctx.moveTo(splitX, 0);
      ctx.lineTo(splitX, height);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (selectedRegion) {
      renderCurrentSelection();
    } else {
      ctx.putImageData(baseImageDataRef.current || original, 0, 0);
    }
  }, [showOriginal, splitCompare, splitPos, selectedRegion, renderCurrentSelection]);

  const getPos = (e) => {
    const canvas = drawingCanvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.round(((e.clientX - rect.left) * canvas.width) / rect.width),
      y: Math.round(((e.clientY - rect.top) * canvas.height) / rect.height),
      scale: canvas.width / rect.width,
    };
  };

  const refreshSelection = () => {
    const mask = selectionMaskRef.current;
    const canvas = canvasRef.current;
    if (!mask || !canvas) return;

    lastPaintRef.current = null;
    const pixels = highlightRegion(mask, canvas.width, canvas.height, null);
    setIsApplied(false);

    if (pixels > 0) {
      setSelectedRegion((prev) => ({
        x: prev?.x ?? 0,
        y: prev?.y ?? 0,
        area: pixels,
        clicks: prev?.clicks ?? 0,
      }));
    } else {
      setSelectedRegion(null);
    }
  };

  const clearSelection = () => {
    const canvas = canvasRef.current;
    if (!canvas || !originalImageDataRef.current) return;

    canvas
      .getContext("2d")
      .putImageData(baseImageDataRef.current || originalImageDataRef.current, 0, 0);

    if (selectionMaskRef.current) clearMask(selectionMaskRef.current);
    const drawing = drawingCanvasRef.current;
    drawing.getContext("2d").clearRect(0, 0, drawing.width, drawing.height);

    polyRef.current = [];
    selectionLogRef.current = [];
    lastPaintRef.current = null;
    lastPointRef.current = null;
    strokeRef.current = null;
    setPolyCount(0);
    setSelectedRegion(null);
    setIsApplied(false);
  };

  // ---------- selection tools ----------
  const selectRegion = (e) => {
    const canvas = canvasRef.current;
    const mask = selectionMaskRef.current;
    if (!canvas || !mask || !originalImageDataRef.current) return;

    const { x, y } = getPos(e);
    const added = floodFillMask(
      originalImageDataRef.current,
      mask,
      x,
      y,
      tolerance,
      edgeMapRef.current,
    );
    if (added === 0) return;

    selectionLogRef.current.push({ type: "click", x, y });
    lastPaintRef.current = null;
    const pixels = highlightRegion(mask, canvas.width, canvas.height, null);

    setIsApplied(false);
    setSelectedRegion((prev) => ({ x, y, area: pixels, clicks: (prev?.clicks ?? 0) + 1 }));
  };

  const commitDrawingToMask = (mode) => {
    const drawing = drawingCanvasRef.current;
    const ctx = drawing.getContext("2d");
    const { width, height } = drawing;
    const strokeData = ctx.getImageData(0, 0, width, height).data;
    const mask = selectionMaskRef.current;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (strokeData[(y * width + x) * 4 + 3] > 40) {
          mask.data[(y + 1) * mask.cols + (x + 1)] = mode === "add" ? 255 : 0;
        }
      }
    }
    ctx.clearRect(0, 0, width, height);
  };

  const startDrawing = (e) => {
    if (!selectionMaskRef.current) return;
    const pos = getPos(e);
    lastPointRef.current = pos;
    strokeRef.current = { points: [{ x: pos.x, y: pos.y }] };
    e.currentTarget.setPointerCapture(e.pointerId);
    drawStroke(pos, pos);
  };

  const drawStroke = (from, to) => {
    const ctx = drawingCanvasRef.current.getContext("2d");
    ctx.lineWidth = brushSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = activeTool === "pencil" ? "rgba(59,130,246,0.6)" : "rgba(239,68,68,0.6)";
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  };

  const draw = (e) => {
    if (!lastPointRef.current) return;
    const pos = getPos(e);
    drawStroke(lastPointRef.current, pos);
    strokeRef.current?.points.push({ x: pos.x, y: pos.y });
    lastPointRef.current = pos;
  };

  const finishDrawing = (e) => {
    if (!lastPointRef.current || !selectionMaskRef.current) {
      lastPointRef.current = null;
      return;
    }

    commitDrawingToMask(activeTool === "pencil" ? "add" : "remove");

    if (strokeRef.current) {
      selectionLogRef.current.push({
        type: "stroke",
        tool: activeTool,
        size: brushSize,
        points: decimate(strokeRef.current.points),
      });
      strokeRef.current = null;
    }

    lastPointRef.current = null;
    refreshSelection();

    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  // Polygon tool: click corners, click the first point (or press Enter) to close
  const drawPolygonPreview = (cursor) => {
    const drawing = drawingCanvasRef.current;
    const ctx = drawing.getContext("2d");
    const points = polyRef.current;
    ctx.clearRect(0, 0, drawing.width, drawing.height);
    if (points.length === 0) return;

    const unit = cursor?.scale || 1;
    ctx.lineWidth = 2 * unit;
    ctx.strokeStyle = "rgba(59,130,246,0.9)";
    ctx.fillStyle = "rgba(59,130,246,0.15)";
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    points.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
    if (cursor) ctx.lineTo(cursor.x, cursor.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    points.forEach((p, index) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, (index === 0 ? 6 : 4) * unit, 0, Math.PI * 2);
      ctx.fillStyle = index === 0 ? "rgba(34,197,94,1)" : "rgba(59,130,246,1)";
      ctx.fill();
    });
  };

  const cancelPolygon = useCallback(() => {
    polyRef.current = [];
    setPolyCount(0);
    const drawing = drawingCanvasRef.current;
    if (drawing) drawing.getContext("2d").clearRect(0, 0, drawing.width, drawing.height);
  }, []);

  const finishPolygon = useCallback(() => {
    const points = polyRef.current;
    if (points.length < 3 || !selectionMaskRef.current) return;

    const drawing = drawingCanvasRef.current;
    const ctx = drawing.getContext("2d");
    ctx.clearRect(0, 0, drawing.width, drawing.height);
    ctx.fillStyle = "rgba(0,0,0,1)";
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    points.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.closePath();
    ctx.fill();

    commitDrawingToMask("add");
    selectionLogRef.current.push({ type: "polygon", points: points.map(({ x, y }) => ({ x, y })) });

    polyRef.current = [];
    setPolyCount(0);
    refreshSelection();
  }, []);

  const addPolygonPoint = (e) => {
    const pos = getPos(e);
    const points = polyRef.current;

    if (points.length >= 3) {
      const dx = pos.x - points[0].x;
      const dy = pos.y - points[0].y;
      if (Math.hypot(dx, dy) < CLOSE_DISTANCE * pos.scale) {
        finishPolygon();
        return;
      }
    }

    points.push({ x: pos.x, y: pos.y });
    setPolyCount(points.length);
    drawPolygonPreview(pos);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (activeTool !== "polygon") return;
      if (e.key === "Escape") cancelPolygon();
      if (e.key === "Enter") finishPolygon();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeTool, cancelPolygon, finishPolygon]);

  const chooseTool = (tool) => {
    if (activeTool === "polygon" && tool !== "polygon") cancelPolygon();
    setActiveTool(tool);
  };

  const handlePointerDown = (e) => {
    if (showOriginal || splitCompare || !imageReady) return;
    if (activeTool === "select") selectRegion(e);
    else if (activeTool === "polygon") addPolygonPoint(e);
    else startDrawing(e);
  };

  const handlePointerMove = (e) => {
    if (showOriginal || splitCompare) return;
    if (activeTool === "polygon") {
      if (polyRef.current.length) drawPolygonPreview(getPos(e));
      return;
    }
    draw(e);
  };

  const handlePointerUp = (e) => {
    if (activeTool === "polygon") return;
    finishDrawing(e);
  };

  // ---------- painting ----------
  const buildPatternData = async (pattern, width, height) => {
    let img = patternImageCache.current.get(pattern.image_url);
    if (!img) {
      img = await loadImage(pattern.image_url);
      patternImageCache.current.set(pattern.image_url, img);
    }

    const temp = document.createElement("canvas");
    temp.width = width;
    temp.height = height;
    const ctx = temp.getContext("2d", { willReadFrequently: true });

    const tileW = Math.max(40, Math.round(width * 0.12 * (pattern.scale || 1)));
    const tileH = Math.max(40, Math.round((img.height * tileW) / img.width));

    for (let y = 0; y < height; y += tileH) {
      for (let x = 0; x < width; x += tileW) {
        ctx.drawImage(img, x, y, tileW, tileH);
      }
    }
    return ctx.getImageData(0, 0, width, height);
  };

  const applyPaint = async () => {
    const canvas = canvasRef.current;
    const mask = selectionMaskRef.current;
    if (!canvas || !mask || !selectedRegion || showOriginal || splitCompare) return;

    const { width, height } = canvas;
    let paint;

    try {
      if (paintMode === "pattern") {
        if (!selectedPattern) {
          alert("Choose a pattern first.");
          return;
        }
        const data = await buildPatternData(selectedPattern, width, height);
        paint = { type: "pattern", data, opacity: opacity / 100, brightness };
      } else {
        paint = {
          type: "colour",
          rgb: hexToRgb(paintColor),
          finish: effectiveFinish,
          opacity: opacity / 100,
          brightness,
        };
      }
    } catch (error) {
      console.log(error);
      alert("Could not load that pattern. Please try another one.");
      return;
    }

    historyRef.current.push({ base: baseImageDataRef.current, layersLen: layers.length });
    if (historyRef.current.length > MAX_HISTORY) historyRef.current.shift();
    setHistoryCount(historyRef.current.length);

    highlightRegion(mask, width, height, paint);
    baseImageDataRef.current = canvas.getContext("2d").getImageData(0, 0, width, height);
    lastPaintRef.current = paint;

    setLayers((prev) => [
      ...prev,
      {
        type: paint.type,
        hex: paint.type === "colour" ? paintColor.toUpperCase() : "",
        finish: paint.type === "colour" ? effectiveFinish : "matte",
        opacity: opacity / 100,
        brightness,
        pattern_id: paint.type === "pattern" ? selectedPattern._id : "",
        pattern_name: paint.type === "pattern" ? selectedPattern.name : "",
        selection: [...selectionLogRef.current],
      },
    ]);
    setIsApplied(true);
    setDirty(true);
  };

  const undoPaint = () => {
    const snapshot = historyRef.current.pop();
    if (!snapshot) return;

    baseImageDataRef.current = snapshot.base;
    setLayers((prev) => prev.slice(0, snapshot.layersLen));
    setHistoryCount(historyRef.current.length);
    clearSelection();
    setDirty(true);
  };

  const resetToOriginal = () => {
    if (!window.confirm("Go back to the original photo? Your saved designs are not deleted.")) return;
    baseImageDataRef.current = originalImageDataRef.current;
    historyRef.current = [];
    setHistoryCount(0);
    setLayers([]);
    clearSelection();
    setDirty(false);
    setShowOriginal(false);
    setSplitCompare(false);
  };

  const openDesign = async (design) => {
    if (dirty && !window.confirm("You have unsaved changes. Open this design anyway?")) return;
    try {
      await loadDesignAsBase(design.painted_image_url);
      historyRef.current = [];
      setHistoryCount(0);
      setLayers(design.layers || []);
      clearSelection();
      setDirty(false);
      setShowOriginal(false);
      setSplitCompare(false);
    } catch (error) {
      console.log(error);
      alert("Could not open that design.");
    }
  };

  const downloadCurrent = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !baseImageDataRef.current) return;

    try {
      canvas.getContext("2d").putImageData(baseImageDataRef.current, 0, 0);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
      if (selectedRegion && !showOriginal && !splitCompare) renderCurrentSelection();
      if (!blob) throw new Error("Image creation failed");

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${project?.name || "room"}-painted.jpg`.replace(/\s+/g, "-");
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("Download failed. Please try again.");
    }
  };

  const saveDesign = async () => {
    const canvas = canvasRef.current;
    if (!canvas || layers.length === 0 || !dirty || showOriginal || splitCompare) return;

    const name = window.prompt("Name this design:", `Design ${designs.length + 1}`);
    if (name === null) return;

    try {
      setSaving(true);

      // Save what the user sees without the blue selection highlight
      canvas.getContext("2d").putImageData(baseImageDataRef.current, 0, 0);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
      if (selectedRegion) renderCurrentSelection();
      if (!blob) throw new Error("Image creation failed");

      const formData = new FormData();
      formData.append("image", blob, "painted-room.jpg");
      formData.append("name", name);
      formData.append("layers", JSON.stringify(layers));

      const response = await createDesign(project._id, formData);
      setDesigns((prev) => [response.design, ...prev]);
      setDirty(false);
      alert("Design saved successfully!");
    } catch (error) {
      console.error("Save design error:", error);
      alert(error.response?.data?.message || "Could not save the design.");
    } finally {
      setSaving(false);
    }
  };

  // ---------- favourites ----------
  const toggleFavourite = async () => {
    const key = paintColor.toUpperCase();
    const was = favourites.includes(key);
    setFavourites((prev) => (was ? prev.filter((c) => c !== key) : [...prev, key]));

    try {
      if (was) await removeFavouriteColour(key);
      else await addFavouriteColour(key);
    } catch (error) {
      console.log(error);
      setFavourites((prev) => (was ? [...prev, key] : prev.filter((c) => c !== key)));
    }
  };

  const pickColour = (hex) => {
    setPaintMode("colour");
    setPaintColor(hex);
  };

  const canApply = Boolean(imageReady && selectedRegion && !showOriginal && !splitCompare);
  const canSave = dirty && layers.length > 0 && !showOriginal && !splitCompare && !saving;
  const cursor = activeTool === "select" || activeTool === "polygon" ? "cursor-crosshair" : "cursor-cell";

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#F8F8F5] dark:bg-[#111411] flex flex-col items-center justify-center p-5">
        <p className="text-sm text-red-500">{loadError}</p>
        <button
          type="button"
          onClick={() => navigate("/allprojects")}
          className="mt-4 bg-[#526B50] text-white px-5 py-3 rounded-lg text-sm"
        >
          Back to projects
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F8F5] dark:bg-[#111411] text-gray-800 dark:text-gray-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <Link
              to="/allprojects"
              className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-[#526B50] dark:hover:text-[#8FB38C]"
            >
              <ArrowLeft size={17} />
              My Projects
            </Link>
            <h1 className="text-xl sm:text-2xl font-semibold mt-1">{project?.name || "Visualizer"}</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/how-to-use"
              className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-[#526B50] dark:hover:text-[#8FB38C]"
            >
              <HelpCircle size={17} />
              <span className="hidden sm:inline">How to use</span>
            </Link>
            <ThemeToggle />
          </div>
        </div>

        <div className="grid lg:grid-cols-[1fr_360px] gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <button type="button" className={toolBtn(activeTool === "select")} onClick={() => chooseTool("select")}>
                Click Select
              </button>
              <button type="button" className={toolBtn(activeTool === "pencil")} onClick={() => chooseTool("pencil")}>
                Pencil
              </button>
              <button type="button" className={toolBtn(activeTool === "eraser")} onClick={() => chooseTool("eraser")}>
                Eraser
              </button>
              <button type="button" className={toolBtn(activeTool === "polygon")} onClick={() => chooseTool("polygon")}>
                Polygon
              </button>

              {activeTool === "select" && (
                <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 ml-1">
                  Tolerance {tolerance}
                  <input
                    type="range"
                    min="6"
                    max="40"
                    value={tolerance}
                    onChange={(e) => setTolerance(Number(e.target.value))}
                  />
                </label>
              )}

              {(activeTool === "pencil" || activeTool === "eraser") && (
                <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 ml-1">
                  Brush {brushSize}px
                  <input
                    type="range"
                    min="6"
                    max="80"
                    value={brushSize}
                    onChange={(e) => setBrushSize(Number(e.target.value))}
                  />
                </label>
              )}

              {activeTool === "polygon" && polyCount > 0 && (
                <>
                  <button
                    type="button"
                    className={`${btn} bg-white dark:bg-[#181C18]`}
                    disabled={polyCount < 3}
                    onClick={finishPolygon}
                  >
                    Close shape
                  </button>
                  <button
                    type="button"
                    className={`${btn} bg-white dark:bg-[#181C18]`}
                    onClick={cancelPolygon}
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>

            <div className="relative bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-2">
              <canvas ref={canvasRef} className="w-full h-auto rounded-xl block" />
              <canvas
                ref={drawingCanvasRef}
                className={`absolute left-2 top-2 right-2 bottom-2 w-[calc(100%-1rem)] h-[calc(100%-1rem)] touch-none ${cursor}`}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
              />
              {!imageReady && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-[#181C18]/80 rounded-2xl text-sm text-gray-500 dark:text-gray-400">
                  Loading your room...
                </div>
              )}
            </div>

            {splitCompare && (
              <div className="mt-3 bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-xl p-3 flex items-center gap-3">
                <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">Original</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={splitPos}
                  onChange={(e) => setSplitPos(Number(e.target.value))}
                  className="flex-1"
                  aria-label="Before and after split position"
                />
                <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">Painted</span>
              </div>
            )}

            <p className="text-xs text-gray-400 mt-3">{disclaimer}</p>

            <div className="flex flex-wrap gap-2 mt-4">
              <button
                type="button"
                className={`${btn} bg-[#526B50] text-white border-[#526B50] hover:bg-[#405640]`}
                disabled={!canApply}
                onClick={applyPaint}
              >
                Apply Paint
              </button>
              <button
                type="button"
                className={`${btn} bg-white dark:bg-[#181C18]`}
                disabled={!selectedRegion}
                onClick={clearSelection}
              >
                Clear Selection (next wall)
              </button>
              <button
                type="button"
                className={`${btn} bg-white dark:bg-[#181C18]`}
                disabled={historyCount === 0}
                onClick={undoPaint}
              >
                Undo
              </button>
              <button
                type="button"
                className={`${btn} ${showOriginal ? "bg-[#526B50] text-white border-[#526B50]" : "bg-white dark:bg-[#181C18]"}`}
                onClick={() => {
                  setSplitCompare(false);
                  setShowOriginal((v) => !v);
                }}
              >
                {showOriginal ? "Show Painted" : "Compare Original"}
              </button>
              <button
                type="button"
                className={`${btn} inline-flex items-center gap-1.5 ${splitCompare ? "bg-[#526B50] text-white border-[#526B50]" : "bg-white dark:bg-[#181C18]"}`}
                disabled={!imageReady}
                onClick={() => {
                  setShowOriginal(false);
                  setSplitCompare((v) => !v);
                }}
              >
                <SplitSquareHorizontal size={15} />
                Split View
              </button>
              <button
                type="button"
                className={`${btn} bg-white dark:bg-[#181C18]`}
                disabled={layers.length === 0}
                onClick={resetToOriginal}
              >
                Reset to Original
              </button>
              <button
                type="button"
                className={`${btn} inline-flex items-center gap-1.5 bg-white dark:bg-[#181C18]`}
                disabled={!imageReady}
                onClick={downloadCurrent}
              >
                <Download size={15} />
                Download
              </button>
              <button
                type="button"
                className={`${btn} bg-[#2f4a2d] text-white border-[#2f4a2d] hover:bg-[#243b22]`}
                disabled={!canSave}
                onClick={saveDesign}
              >
                {saving ? "Saving..." : "Save Design"}
              </button>
            </div>

            {selectedRegion && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">
                Selected area: {selectedRegion.area.toLocaleString()} px
                {isApplied ? " · paint applied" : ""}
              </p>
            )}

            {layers.length > 0 && (
              <div className="mt-4 bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-4">
                <h3 className="text-sm font-semibold mb-2">Applied paint ({layers.length})</h3>
                <div className="flex flex-wrap gap-3">
                  {layers.map((layer, index) => (
                    <div key={index} className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                      {layer.type === "pattern" ? (
                        <span className="w-5 h-5 rounded border border-gray-200 dark:border-gray-700 flex items-center justify-center text-[9px]">
                          P
                        </span>
                      ) : (
                        <span
                          className="w-5 h-5 rounded-full border border-gray-200 dark:border-gray-700"
                          style={{ backgroundColor: layer.hex }}
                        />
                      )}
                      {layer.type === "pattern" ? layer.pattern_name || "Pattern" : `${layer.hex} · ${layer.finish}`}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-5">
            <div className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-4">
              <div className="flex gap-2 mb-4">
                <button type="button" className={toolBtn(paintMode === "colour")} onClick={() => setPaintMode("colour")}>
                  Colour
                </button>
                <button type="button" className={toolBtn(paintMode === "pattern")} onClick={() => setPaintMode("pattern")}>
                  Pattern
                </button>
              </div>

              {paintMode === "colour" ? (
                <>
                  <div className="flex items-center gap-3 mb-4">
                    <input
                      type="color"
                      value={paintColor}
                      onChange={(e) => setPaintColor(e.target.value)}
                      className="h-10 w-14 border border-gray-200 dark:border-gray-700 rounded cursor-pointer bg-transparent"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{paintColor.toUpperCase()}</p>
                      <p className="text-xs text-gray-400">
                        rgb({rgbObj.r}, {rgbObj.g}, {rgbObj.b})
                      </p>
                    </div>
                    <button type="button" onClick={toggleFavourite} aria-label="Toggle favourite colour">
                      <Heart size={22} className={isFavourite ? "fill-red-500 text-red-500" : "text-gray-400"} />
                    </button>
                  </div>

                  {favourites.length > 0 && (
                    <div className="mb-4">
                      <p className="text-xs text-gray-400 mb-2">Favourites</p>
                      <div className="flex flex-wrap gap-2">
                        {favourites.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => pickColour(hex)}
                            className={`w-7 h-7 rounded-full border-2 ${
                              paintColor.toUpperCase() === hex
                                ? "border-[#526B50] dark:border-[#8FB38C]"
                                : "border-white dark:border-gray-700 shadow"
                            }`}
                            style={{ backgroundColor: hex }}
                            aria-label={`Use ${hex}`}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search colours..."
                    className="w-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111411] rounded-lg px-3 py-2 text-sm mb-3 outline-none focus:border-[#526B50] dark:focus:border-[#8FB38C]"
                  />

                  <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-4 gap-3 max-h-56 overflow-y-auto pr-1">
                    {visiblePalette.map((c) => (
                      <button
                        key={c._id || c.hex}
                        type="button"
                        onClick={() => pickColour(c.hex)}
                        title={`${c.name} ${c.hex}`}
                        className="text-left"
                      >
                        <span
                          className={`block h-10 rounded-lg border-2 ${
                            paintColor.toLowerCase() === c.hex.toLowerCase()
                              ? "border-[#526B50] dark:border-[#8FB38C]"
                              : "border-transparent"
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                        <span className="block text-[10px] text-gray-500 dark:text-gray-400 truncate mt-1">
                          {c.name}
                        </span>
                      </button>
                    ))}
                  </div>

                  <p className="text-xs text-gray-400 mt-4 mb-2">Finish</p>
                  <div className="flex flex-wrap gap-2">
                    {FINISHES.map((f) => (
                      <button
                        key={f}
                        type="button"
                        disabled={!allowedFinishes.includes(f)}
                        onClick={() => setFinish(f)}
                        className={`${toolBtn(effectiveFinish === f)} capitalize disabled:opacity-40`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </>
              ) : patterns.length === 0 ? (
                <p className="text-sm text-gray-400">
                  No patterns available yet. An admin can add them from the Admin Panel.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-3 max-h-72 overflow-y-auto pr-1">
                  {patterns.map((p) => (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => setSelectedPattern(p)}
                      className="text-left"
                    >
                      <img
                        src={p.image_url}
                        alt={p.name}
                        className={`h-16 w-full object-cover rounded-lg border-2 ${
                          selectedPattern?._id === p._id
                            ? "border-[#526B50] dark:border-[#8FB38C]"
                            : "border-transparent"
                        }`}
                      />
                      <span className="block text-[10px] text-gray-500 dark:text-gray-400 truncate mt-1">
                        {p.name}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-5 space-y-3">
                <label className="block text-xs text-gray-500 dark:text-gray-400">
                  Opacity {opacity}%
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={opacity}
                    onChange={(e) => setOpacity(Number(e.target.value))}
                    className="w-full"
                  />
                </label>
                <label className="block text-xs text-gray-500 dark:text-gray-400">
                  Brightness {brightness > 0 ? "+" : ""}
                  {brightness}%
                  <input
                    type="range"
                    min="-30"
                    max="30"
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="w-full"
                  />
                </label>
              </div>
            </div>

            <div className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold">Your design trials ({designs.length})</h3>
                <Link to={`/saved-design/${id}`} className="text-xs text-[#526B50] dark:text-[#8FB38C]">
                  Manage
                </Link>
              </div>
              {designs.length === 0 ? (
                <p className="text-xs text-gray-400">Saved designs of this room appear here.</p>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  {designs.map((d) => (
                    <button key={d._id} type="button" onClick={() => openDesign(d)} className="text-left">
                      <img src={d.painted_image_url} alt={d.name} className="h-14 w-full object-cover rounded-lg" />
                      <span className="block text-[10px] text-gray-500 dark:text-gray-400 truncate mt-1">
                        {d.name}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Visualizer;
