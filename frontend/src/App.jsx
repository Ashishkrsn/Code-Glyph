import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  Upload,
  Download,
  Code2,
  Sliders,
  Layers,
  Sparkles,
  Volume2,
  MousePointer2,
  Maximize2,
  Wand2,
  Pencil,
  Square,
  Type,
  Terminal,
  Copy,
  Move,
  Trash2,
  X,
  CheckCircle2,
  Loader2,
  Cpu,
  Flower2,
  Leaf,
  Sprout,
  Ribbon,
  Film,
} from "lucide-react";
import {
  LANGUAGE_META,
  STAGE_DEFS,
  STAGE_FN_BY_LANG,
  getScrollingCodeWindow,
  tokenizeCodeLine,
} from "./utils/codeScript";
import {
  ANIMATION_ENGINES,
  THEME_COLORS,
  VISUAL_STYLES,
  buildHighResGlyphGrid,
  createDefaultBouquetDataUrl,
  drawHighResGlyphFrame,
} from "./utils/glyphRenderer";

const BACKEND_URL = "http://127.0.0.1:8765";

export default function App() {
  const [activeNav, setActiveNav] = useState("Workspace");
  const [rightTab, setRightTab] = useState("Render Controls");
  const [activeTool, setActiveTool] = useState("select");
  const [showCodeOverlay, setShowCodeOverlay] = useState(true);

  const [imageUrl, setImageUrl] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imageMeta, setImageMeta] = useState({ name: "bouquet_hd.png", width: 1280, height: 720 });
  const fileInputRef = useRef(null);

  const [backendStatus, setBackendStatus] = useState({
    connected: false,
    pythonVersion: "3.11",
    ffmpeg: false,
    aiDepth: false,
  });

  const [layers, setLayers] = useState([
    { id: 0, name: "Stems", detection: 96, enabled: true, icon: "sprout" },
    { id: 1, name: "Leaves", detection: 92, enabled: true, icon: "leaf" },
    { id: 2, name: "Rosebuds", detection: 95, enabled: true, icon: "flower" },
    { id: 3, name: "Blooms", detection: 98, enabled: true, icon: "sparkles" },
    { id: 4, name: "Ribbon", detection: 89, enabled: true, icon: "ribbon" },
  ]);

  // Render Controls
  const [gridDensity, setGridDensity] = useState(170);
  const [font, setFont] = useState("JetBrains Mono NF");
  const [charset, setCharset] = useState("2x4 Sub-Pixel Braille (Ultra HD)");
  const [colorMapping, setColorMapping] = useState("Full RGB Glow");
  const [animationMethod, setAnimationMethod] = useState("Phyllotaxis Bloom & Growth");
  const [easing, setEasing] = useState("Smooth Step");
  const [edgeContrast, setEdgeContrast] = useState(0.62);
  const [bloomIntensity, setBloomIntensity] = useState(0.42);
  const [parallaxOrbit, setParallaxOrbit] = useState(5.5);
  const [noiseFilter, setNoiseFilter] = useState(false);
  const [crtScanlines, setCrtScanlines] = useState(false);
  const [chromaticSplit, setChromaticSplit] = useState(false);

  // Multi-Language Code Overlay
  const [codeLang, setCodeLang] = useState("Python");
  const [codeFile, setCodeFile] = useState("episodes/bouquet.py");
  const [highlightColor, setHighlightColor] = useState("Crimson Red");
  const [codeFontSize, setCodeFontSize] = useState(11);
  const [syncMode, setSyncMode] = useState("Auto-Scroll 260+ Lines");

  // Export Presets
  const [exportFormat, setExportFormat] = useState("MP4 (H.264)");
  const [resolution, setResolution] = useState("1920x1080 (16:9)");
  const [fps, setFps] = useState(60);
  const [audioMode, setAudioMode] = useState("Off");

  // Timeline
  const totalFrames = 450;
  const [currentFrame, setCurrentFrame] = useState(210);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isLooping, setIsLooping] = useState(true);
  const [volume, setVolume] = useState(72);
  const [glyphStats, setGlyphStats] = useState({
    activeGlyphs: 194210,
    totalGlyphs: 218400,
    subPixelRes: "340x368",
  });

  const [exportState, setExportState] = useState({
    open: false,
    status: "idle",
    percent: 0,
    frame: 0,
    total: 240,
    downloadUrl: null,
    message: "",
  });

  const canvasRef = useRef(null);
  const gridRef = useRef(null);
  const theme = THEME_COLORS[highlightColor] || THEME_COLORS["Crimson Red"];

  useEffect(() => {
    document.documentElement.style.setProperty("--accent", theme.hex);
    document.documentElement.style.setProperty("--accent-bright", theme.bright);
    document.documentElement.style.setProperty("--accent-soft", `rgba(${theme.rgb.join(",")}, 0.16)`);
  }, [theme]);

  // Auto-update filename when user switches programming language
  const handleLanguageChange = (newLang) => {
    setCodeLang(newLang);
    const meta = LANGUAGE_META[newLang];
    if (meta?.defaultFile) setCodeFile(meta.defaultFile);
  };

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/health`);
        if (res.ok) {
          const data = await res.json();
          setBackendStatus({
            connected: true,
            pythonVersion: data.python_version || "3.11",
            ffmpeg: Boolean(data.ffmpeg),
            aiDepth: Boolean(data.ai_depth),
          });
          return;
        }
      } catch {
        // Standalone preview
      }
      setBackendStatus((prev) => ({ ...prev, connected: false }));
    };
    checkHealth();
    const id = setInterval(checkHealth, 6000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setImageUrl(createDefaultBouquetDataUrl());
  }, []);

  useEffect(() => {
    if (!imageUrl) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      gridRef.current = buildHighResGlyphGrid(img, gridDensity, edgeContrast, noiseFilter);
      renderCurrentFrame(currentFrame);
    };
    img.src = imageUrl;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageUrl, gridDensity, edgeContrast, noiseFilter]);

  const enabledLayersArray = useMemo(() => layers.map((l) => l.enabled), [layers]);

  const renderCurrentFrame = (frameNum) => {
    const canvas = canvasRef.current;
    if (!canvas || !gridRef.current) return;
    const ctx = canvas.getContext("2d");
    const stats = drawHighResGlyphFrame(ctx, canvas.width, canvas.height, gridRef.current, frameNum / totalFrames, {
      charset,
      font,
      colorMapping,
      animationMethod,
      easing,
      highlightColor,
      bloomIntensity,
      parallaxOrbit,
      crtScanlines,
      chromaticSplit,
      codeLanguage: codeLang,
      enabledLayers: enabledLayersArray,
    });
    const mult = charset.includes("Braille") || charset.includes("Octant") ? 8 : 4;
    setGlyphStats({
      activeGlyphs: stats.activeGlyphs * mult,
      totalGlyphs: Math.max(stats.activeGlyphs * mult, stats.totalGlyphs * mult),
      subPixelRes: stats.subPixelRes || "340x368",
    });
  };

  useEffect(() => {
    renderCurrentFrame(currentFrame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    currentFrame,
    charset,
    font,
    colorMapping,
    animationMethod,
    easing,
    highlightColor,
    bloomIntensity,
    parallaxOrbit,
    crtScanlines,
    chromaticSplit,
    codeLang,
    enabledLayersArray,
  ]);

  useEffect(() => {
    if (!isPlaying) return;
    let rafId;
    let lastTime = performance.now();
    const frameInterval = 1000 / Math.min(60, fps);
    const tick = (now) => {
      if (now - lastTime >= frameInterval) {
        lastTime = now;
        setCurrentFrame((prev) => {
          if (prev >= totalFrames) {
            if (isLooping) return 0;
            setIsPlaying(false);
            return totalFrames;
          }
          return prev + 1;
        });
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, isLooping, fps]);

  const handleFileUpload = async (file) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setImageFile(file);
    setImageUrl(url);
    const probe = new Image();
    probe.onload = () => setImageMeta({ name: file.name, width: probe.naturalWidth, height: probe.naturalHeight });
    probe.src = url;

    if (backendStatus.connected) {
      try {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch(`${BACKEND_URL}/api/analyze`, { method: "POST", body: fd });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.layers) && data.layers.length === 5) {
            setLayers((prev) => prev.map((item, idx) => ({ ...item, detection: data.layers[idx].detection, enabled: true })));
          }
        }
      } catch {
        // Keep defaults
      }
    }
  };

  const progress = currentFrame / totalFrames;
  const activeStageIdx = Math.min(4, Math.floor(progress * 5));
  const langStageFns = STAGE_FN_BY_LANG[codeLang] || STAGE_FN_BY_LANG.Python;
  const activeStageFn = langStageFns[activeStageIdx] || "render()";
  const orbitDeg = (Math.sin(progress * Math.PI * 2) * parallaxOrbit).toFixed(1);
  const codeWindow = useMemo(() => getScrollingCodeWindow(codeLang, progress, 8), [codeLang, progress]);
  const commentPrefix = (LANGUAGE_META[codeLang] || LANGUAGE_META.Python).commentPrefix;

  const toggleLayer = (id) => setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, enabled: !l.enabled } : l)));
  const jumpToStage = (stageIdx) => setCurrentFrame(Math.round(((stageIdx + 0.42) / 5) * totalFrames));

  const handleExportVideo = async () => {
    setExportState({
      open: true,
      status: "rendering",
      percent: 0,
      frame: 0,
      total: 240,
      downloadUrl: null,
      message: backendStatus.connected
        ? `Rendering 16:9 ${charset} MP4 with ${codeLang} HUD via Python + FFmpeg...`
        : "Python backend offline — capturing browser HD WebM...",
    });

    if (backendStatus.connected) {
      try {
        let uploadBlob = imageFile;
        if (!uploadBlob && imageUrl) {
          const r = await fetch(imageUrl);
          uploadBlob = await r.blob();
        }
        const fd = new FormData();
        fd.append("file", uploadBlob, imageMeta.name || "source.png");
        fd.append("grid_density", String(gridDensity));
        fd.append("charset", charset);
        fd.append("color_mapping", colorMapping);
        fd.append("animation_method", animationMethod);
        fd.append("easing", easing);
        fd.append("edge_contrast", String(edgeContrast));
        fd.append("noise_filter", String(noiseFilter));
        fd.append("code_file", codeFile);
        fd.append("code_language", codeLang);
        fd.append("highlight_color", theme.hex);
        fd.append("code_font_size", String(codeFontSize));
        fd.append("sync_mode", syncMode);
        fd.append("resolution", resolution.split(" ")[0]);
        fd.append("fps", String(Math.min(30, fps)));
        fd.append("duration_sec", "8");
        fd.append("parallax_orbit", String(parallaxOrbit));
        fd.append("bloom_intensity", String(bloomIntensity));
        fd.append("crt_scanlines", String(crtScanlines));
        fd.append("chromatic_split", String(chromaticSplit));
        fd.append("enabled_layers", layers.map((l) => (l.enabled ? "1" : "0")).join(","));

        const startRes = await fetch(`${BACKEND_URL}/api/export`, { method: "POST", body: fd });
        if (!startRes.ok) throw new Error("Failed to start export job");
        const { job_id } = await startRes.json();

        const poll = setInterval(async () => {
          try {
            const stRes = await fetch(`${BACKEND_URL}/api/export/${job_id}/status`);
            const st = await stRes.json();
            setExportState((prev) => ({
              ...prev,
              status: st.status,
              percent: st.percent,
              frame: st.frame,
              total: st.total_frames,
              downloadUrl: st.status === "completed" ? `${BACKEND_URL}/api/export/${job_id}/download` : null,
              message: st.error || prev.message,
            }));
            if (st.status === "completed" || st.status === "failed") clearInterval(poll);
          } catch {
            clearInterval(poll);
          }
        }, 500);
        return;
      } catch (err) {
        setExportState((prev) => ({ ...prev, status: "failed", message: err.message || "Export failed" }));
        return;
      }
    }

    try {
      const canvas = canvasRef.current;
      const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: "video/webm" });
      const chunks = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      recorder.onstop = () => {
        setExportState({
          open: true,
          status: "completed",
          percent: 100,
          frame: 150,
          total: 150,
          downloadUrl: URL.createObjectURL(new Blob(chunks, { type: "video/webm" })),
          message: "HD WebM ready! Start the Python backend for H.264 MP4 + Multi-Language HUD burn-in.",
        });
      };
      recorder.start();
      let f = 0;
      const timer = setInterval(() => {
        f++;
        setCurrentFrame(Math.round((f / 150) * totalFrames));
        setExportState((prev) => ({ ...prev, frame: f, total: 150, percent: Math.round((f / 150) * 100) }));
        if (f >= 150) { clearInterval(timer); recorder.stop(); }
      }, 33);
    } catch {
      setExportState((prev) => ({ ...prev, status: "failed", message: "Start the Python backend to export MP4." }));
    }
  };

  const formatTimecode = (f) => {
    const secs = (f / totalFrames) * 15;
    return `${String(Math.floor(secs / 60)).padStart(2, "0")}:${(secs % 60).toFixed(2).padStart(5, "0")}`;
  };

  const renderLayerIcon = (name) => {
    switch (name) {
      case "sprout": return <Sprout className="w-3.5 h-3.5 text-emerald-400" />;
      case "leaf": return <Leaf className="w-3.5 h-3.5 text-green-400" />;
      case "flower": return <Flower2 className="w-3.5 h-3.5 text-rose-400" />;
      case "sparkles": return <Sparkles className="w-3.5 h-3.5 text-pink-400" />;
      default: return <Ribbon className="w-3.5 h-3.5 text-slate-300" />;
    }
  };

  const tokenColor = (type, isActive) => {
    if (type === "comment") return "#64748B";
    if (type === "keyword") return isActive ? "#FDA4AF" : "#F472B6";
    if (type === "func") return "#60A5FA";
    if (type === "number") return "#FBBF24";
    if (type === "string") return "#34D399";
    return isActive ? "#FFF1F2" : "#CBD5E1";
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#090A0F] text-slate-100 select-none overflow-hidden">
      {/* TOP BAR */}
      <header className="h-12 shrink-0 bg-[#10131A] border-b border-white/[0.07] px-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#FF5F56]" />
            <span className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
            <span className="w-3 h-3 rounded-full bg-[#27C93F]" />
          </div>
          <div className="flex items-center gap-2 font-semibold tracking-tight text-[15px]">
            <Code2 className="w-5 h-5" style={{ color: theme.bright }} />
            <span>CodeGlyph</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-400">v3.0 ULTIMATE</span>
          </div>
        </div>

        <nav className="flex items-center gap-1 bg-[#0B0D13] p-1 rounded-lg border border-white/[0.06]">
          {["Workspace", "Timeline", "Assets", "Presets", "Export"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveNav(tab)}
              className={`px-3.5 py-1 rounded-md text-xs font-medium transition-all ${
                activeNav === tab ? "bg-[#1A1F2C] text-white shadow-sm border border-white/[0.08]" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <div className="px-2.5 py-1 rounded-md bg-[#161A24] border border-white/[0.07] text-[11px] text-slate-300 flex items-center gap-1.5">
            <Play className="w-3 h-3 text-slate-400" />
            <span>Preview FPS: {fps}</span>
          </div>
          <div
            className="px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1.5 border"
            style={{
              backgroundColor: backendStatus.connected ? `rgba(${theme.rgb.join(",")}, 0.14)` : "rgba(100,116,139,0.14)",
              borderColor: backendStatus.connected ? `rgba(${theme.rgb.join(",")}, 0.4)` : "rgba(100,116,139,0.3)",
              color: backendStatus.connected ? theme.bright : "#94A3B8",
            }}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Python Backend: {backendStatus.connected ? (backendStatus.aiDepth ? "Active (AI Depth)" : "Active") : "Standby"}</span>
          </div>
          <button
            onClick={handleExportVideo}
            className="px-3.5 py-1.5 rounded-md text-xs font-semibold text-white flex items-center gap-1.5 shadow-lg transition-transform active:scale-95"
            style={{
              background: `linear-gradient(135deg, ${theme.bright}, ${theme.hex})`,
              boxShadow: `0 0 18px rgba(${theme.rgb.join(",")}, 0.35)`,
            }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Video</span>
          </button>
        </div>
      </header>

      {/* SUB-HEADER */}
      <div className="h-9 shrink-0 bg-[#0D1017] border-b border-white/[0.06] px-4 flex items-center justify-between text-xs">
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2 text-slate-200 font-medium">
            <Film className="w-4 h-4 text-slate-400" />
            <span>GlyphCode Studio</span>
          </div>
          <div className="flex items-center gap-3.5 text-slate-400 text-[11px]">
            {["File", "Edit", "Process", "Animation", "View", "Export"].map((m) => (
              <button key={m} onClick={() => m === "File" && fileInputRef.current?.click()} className="hover:text-white transition-colors">
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="text-[11px] text-slate-400 font-mono">
          Project: <span className="text-slate-200">bouquet_v3.gc</span>
          <span className="mx-2 text-slate-600">&gt;</span>
          Source: <span className="text-slate-200">{imageMeta.name}</span>
          <span className="mx-2 text-slate-600">·</span>
          HUD: <span style={{ color: theme.bright }}>{codeLang}</span>
        </div>

        <button
          onClick={() => setShowCodeOverlay((v) => !v)}
          className="px-2.5 py-1 rounded-md bg-[#161A24] hover:bg-[#1E2432] border border-white/[0.08] text-[11px] text-slate-300 flex items-center gap-1.5 transition-colors"
        >
          <Maximize2 className="w-3 h-3" />
          <span>{showCodeOverlay ? "Hide Code HUD" : "Show Code HUD"}</span>
        </button>
      </div>

      {/* MAIN 3-COLUMN WORKSPACE */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* LEFT SIDEBAR */}
        <aside className="w-[260px] shrink-0 bg-[#0F1219] border-r border-white/[0.07] p-3 flex flex-col gap-3 overflow-y-auto">
          <section className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-slate-300">
              <span className="flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-slate-400" />
                Source Asset
              </span>
              <button onClick={() => fileInputRef.current?.click()} className="text-[11px] hover:underline" style={{ color: theme.bright }}>
                Replace
              </button>
            </div>
            <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => handleFileUpload(e.target.files?.[0])} />
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); handleFileUpload(e.dataTransfer.files?.[0]); }}
              className="group relative h-[118px] rounded-lg bg-[#161B26] border border-white/[0.08] hover:border-rose-500/50 overflow-hidden cursor-pointer flex items-center justify-center transition-colors"
            >
              {imageUrl ? <img src={imageUrl} alt="Source" className="h-full w-full object-contain bg-[#06070A]" /> : <span className="text-xs text-slate-500">Drop Image</span>}
              <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[11px] font-medium text-white">
                Click or Drop Image
              </div>
            </div>
            <div className="text-center text-[11px] text-slate-400 font-mono truncate">
              {imageMeta.name} ({imageMeta.width}x{imageMeta.height})
            </div>
          </section>

          <div className="h-px bg-white/[0.06]" />

          <section className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              <span>Layer Segmentation</span>
            </div>
            <div className="space-y-2">
              {layers.map((layer) => (
                <div key={layer.id} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    {renderLayerIcon(layer.icon)}
                    <span className="text-slate-200 truncate">
                      {layer.name} <span className="text-[11px] text-slate-500">({layer.detection}%)</span>
                    </span>
                  </div>
                  <button
                    onClick={() => toggleLayer(layer.id)}
                    className="w-8 h-4.5 rounded-full p-0.5 transition-colors shrink-0 flex items-center"
                    style={{ backgroundColor: layer.enabled ? theme.bright : "#262C3C", justifyContent: layer.enabled ? "flex-end" : "flex-start" }}
                  >
                    <span className="w-3.5 h-3.5 rounded-full bg-white shadow" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <div className="h-px bg-white/[0.06]" />

          <section className="space-y-2 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <Sliders className="w-3.5 h-3.5 text-slate-400" />
              <span>Sequence Stages</span>
            </div>
            <div className="space-y-1.5">
              {STAGE_DEFS.map((st, idx) => {
                const isActive = idx === activeStageIdx;
                return (
                  <button
                    key={st.id}
                    onClick={() => jumpToStage(idx)}
                    className="w-full text-left px-3 py-2 rounded-md text-xs font-medium transition-all border"
                    style={{
                      backgroundColor: isActive ? `rgba(${theme.rgb.join(",")}, 0.14)` : "#141822",
                      borderColor: isActive ? `rgba(${theme.rgb.join(",")}, 0.65)` : "rgba(255,255,255,0.06)",
                      color: isActive ? "#FFFFFF" : "#CBD5E1",
                    }}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          </section>
        </aside>

        {/* CENTER WORKSPACE */}
        <main className="flex-1 min-w-0 flex flex-col bg-[#0A0C11] relative overflow-hidden">
          <div className="flex-1 min-h-0 flex relative p-3.5 gap-3 overflow-hidden">
            {/* Floating Tool Strip */}
            <div className="w-10 shrink-0 bg-[#121620] border border-white/[0.07] rounded-lg py-2 flex flex-col items-center gap-1.5 self-start">
              {[
                { id: "select", icon: MousePointer2, label: "Select" },
                { id: "fit", icon: Maximize2, label: "Fit 16:9" },
                { id: "wand", icon: Wand2, label: "Auto Segment" },
                { id: "pencil", icon: Pencil, label: "Mask Brush" },
                { id: "box", icon: Square, label: "Region" },
                { id: "text", icon: Type, label: "Glyph Text" },
                { id: "code", icon: Terminal, label: "Toggle Code HUD" },
                { id: "copy", icon: Copy, label: "Copy Frame" },
                { id: "move", icon: Move, label: "3D Orbit" },
                { id: "clear", icon: Trash2, label: "Restart" },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeTool === t.id;
                return (
                  <button
                    key={t.id}
                    title={t.label}
                    onClick={() => {
                      setActiveTool(t.id);
                      if (t.id === "code") setShowCodeOverlay((v) => !v);
                      if (t.id === "clear") setCurrentFrame(0);
                    }}
                    className="w-7 h-7 rounded-md flex items-center justify-center transition-colors"
                    style={{ backgroundColor: active ? `rgba(${theme.rgb.join(",")}, 0.2)` : "transparent", color: active ? theme.bright : "#94A3B8" }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>

            {/* 16:9 HD Preview + Multi-Language Scrolling Code Panel */}
            <div className="flex-1 min-w-0 flex flex-col items-center justify-center gap-2.5 overflow-hidden">
              <div className="w-full max-w-[860px] flex-1 min-h-0 flex items-center justify-center">
                <div className="w-full max-h-full aspect-video bg-black rounded-xl border border-white/[0.1] shadow-2xl overflow-hidden relative flex items-center justify-center">
                  <canvas ref={canvasRef} width={1280} height={720} className="w-full h-full object-contain" />
                  <div className="absolute top-2.5 left-3 px-2 py-0.5 rounded bg-black/75 border border-white/10 text-[10px] font-mono text-slate-300">
                    {charset.toUpperCase()}
                  </div>
                  <div className="absolute top-2.5 right-3 px-2 py-0.5 rounded bg-black/75 border border-white/10 text-[10px] font-mono text-slate-400">
                    16:9 · ORBIT {orbitDeg}° {crtScanlines ? "· CRT" : ""} {chromaticSplit ? "· RGB" : ""}
                  </div>
                </div>
              </div>

              {showCodeOverlay && (
                <div className="w-full max-w-[820px] shrink-0 bg-[#0E1118]/95 border border-white/[0.1] rounded-xl shadow-2xl overflow-hidden backdrop-blur-md">
                  <div className="px-3.5 py-1.5 border-b border-white/[0.07] flex items-center justify-between text-[11px] font-mono text-slate-300">
                    <div className="flex items-center gap-2 truncate">
                      <span className="px-1.5 py-0.5 rounded bg-white/[0.06] text-[10px] text-slate-300">{codeLang}</span>
                      <span className="text-slate-400">{codeFile}</span>
                      <span className="text-slate-600">&gt;</span>
                      <span style={{ color: theme.bright }}>{activeStageFn}</span>
                      <span className="text-slate-500 text-[10px]">
                        [line {codeWindow.activeLineNum} / {codeWindow.totalLines}]
                      </span>
                    </div>
                    <button onClick={() => setShowCodeOverlay(false)} className="text-slate-500 hover:text-slate-200 transition-colors">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="py-1.5 font-mono leading-[1.45]" style={{ fontSize: `${Math.max(10, Math.min(13, codeFontSize))}px` }}>
                    {codeWindow.lines.map((line) => {
                      const tokens = tokenizeCodeLine(line.code, codeLang);
                      return (
                        <div
                          key={line.num}
                          className="px-3.5 py-[1px] flex items-center justify-between gap-3 transition-colors"
                          style={{
                            backgroundColor: line.isActive ? `rgba(${theme.rgb.join(",")}, 0.18)` : "transparent",
                            borderLeft: line.isActive ? `2px solid ${theme.bright}` : "2px solid transparent",
                          }}
                        >
                          <div className="flex items-center gap-3 min-w-0 truncate">
                            <span className="w-7 text-right text-slate-600 select-none shrink-0">{String(line.num).padStart(3, "0")}</span>
                            <span className="truncate whitespace-pre">
                              {tokens.map((tok, i) => (
                                <span key={i} style={{ color: tokenColor(tok.type, line.isActive) }}>{tok.text}</span>
                              ))}
                            </span>
                          </div>
                          {line.isActive && (
                            <span
                              className="text-[10px] shrink-0 font-mono px-1.5 py-0.5 rounded"
                              style={{ backgroundColor: `rgba(${theme.rgb.join(",")}, 0.22)`, color: "#FFE4E6" }}
                            >
                              {commentPrefix} t={progress.toFixed(3)} | orbit={orbitDeg}° | glyphs={glyphStats.activeGlyphs.toLocaleString()}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="px-3.5 py-1.5 border-t border-white/[0.07] bg-[#0B0D13] flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>frame {currentFrame}/{totalFrames} · {codeLang} ({codeWindow.totalLines} lines)</span>
                    <span>{glyphStats.activeGlyphs.toLocaleString()} / {glyphStats.totalGlyphs.toLocaleString()} sub-glyphs</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* TIMELINE */}
          <div className="h-[82px] shrink-0 bg-[#0E1118] border-t border-white/[0.07] px-4 py-2 flex flex-col justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <button onClick={() => setIsPlaying((p) => !p)} className="w-7 h-7 rounded-md bg-[#191E2B] hover:bg-[#232A3C] flex items-center justify-center text-white">
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                </button>
                <button onClick={() => setCurrentFrame((f) => Math.max(0, f - 10))} className="p-1 text-slate-400 hover:text-white"><SkipBack className="w-3.5 h-3.5" /></button>
                <button onClick={() => setCurrentFrame((f) => Math.min(totalFrames, f + 10))} className="p-1 text-slate-400 hover:text-white"><SkipForward className="w-3.5 h-3.5" /></button>
                <button onClick={() => setIsLooping((l) => !l)} className="p-1" style={{ color: isLooping ? theme.bright : "#64748B" }}><Repeat className="w-3.5 h-3.5" /></button>
              </div>

              <div className="flex-1 flex flex-col gap-1">
                <div className="flex justify-between text-[10px] font-mono text-slate-500 px-0.5">
                  {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45].map((tick) => <span key={tick}>{tick}</span>)}
                </div>
                <div className="relative flex items-center">
                  <div className="w-full h-1.5 bg-[#1D2331] rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${(currentFrame / totalFrames) * 100}%`, backgroundColor: theme.bright }} />
                  </div>
                  <input type="range" min={0} max={totalFrames} value={currentFrame} onChange={(e) => setCurrentFrame(Number(e.target.value))} className="absolute inset-0 w-full opacity-0 cursor-pointer" />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <span className="font-mono text-slate-400">{formatTimecode(currentFrame)} / 00:15.00 ({currentFrame}/{totalFrames})</span>
              <div className="flex items-center gap-2">
                {STAGE_DEFS.slice(0, 4).map((st, idx) => (
                  <button key={st.id} onClick={() => jumpToStage(idx)} className="px-2 py-0.5 rounded bg-[#161B26] hover:bg-[#1E2432] border border-white/[0.06] text-[10px] font-mono text-slate-300 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: st.pillColor }} />
                    <span>{langStageFns[idx]?.replace("()", "")}</span>
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 w-28">
                <Volume2 className="w-3.5 h-3.5 text-slate-400" />
                <input type="range" min={0} max={100} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="cg-slider w-full" />
              </div>
            </div>
          </div>
        </main>

        {/* RIGHT INSPECTOR SIDEBAR */}
        <aside className="w-[314px] shrink-0 bg-[#0F1219] border-l border-white/[0.07] p-3 flex flex-col gap-3 overflow-y-auto">
          <div className="grid grid-cols-2 bg-[#161A24] p-0.5 rounded-lg border border-white/[0.06] text-xs font-medium">
            {["Render Controls", "Code Overlay"].map((tab) => (
              <button key={tab} onClick={() => setRightTab(tab)} className={`py-1.5 rounded-md transition-colors ${rightTab === tab ? "bg-[#222838] text-white shadow" : "text-slate-400 hover:text-slate-200"}`}>
                {tab}
              </button>
            ))}
          </div>

          {/* VISUAL CODE LANGUAGE / GLYPH SETTINGS */}
          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-slate-400" />
              Glyph &amp; Visual Language
            </h3>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">Grid Density:</span>
                <span className="text-slate-200 font-mono">{gridDensity} cols</span>
              </div>
              <input type="range" min={75} max={220} value={gridDensity} onChange={(e) => setGridDensity(Number(e.target.value))} className="cg-slider w-full" />
            </div>

            <div className="grid grid-cols-[92px_1fr] items-center gap-2 text-[11px]">
              <span className="text-slate-400">Visual Style:</span>
              <select value={charset} onChange={(e) => setCharset(e.target.value)} className="bg-[#161B26] border border-white/[0.08] rounded-md px-2 py-1.5 text-slate-200 outline-none">
                {VISUAL_STYLES.map((s) => <option key={s}>{s}</option>)}
              </select>

              <span className="text-slate-400">Color Mapping:</span>
              <select value={colorMapping} onChange={(e) => setColorMapping(e.target.value)} className="bg-[#161B26] border border-white/[0.08] rounded-md px-2 py-1.5 text-slate-200 outline-none">
                <option>Full RGB Glow</option>
                <option>Original RGB</option>
                <option>Crimson Monochrome</option>
                <option>Terminal Green</option>
                <option>Pure White</option>
              </select>

              <span className="text-slate-400">Font:</span>
              <select value={font} onChange={(e) => setFont(e.target.value)} className="bg-[#161B26] border border-white/[0.08] rounded-md px-2 py-1.5 text-slate-200 outline-none">
                <option>JetBrains Mono NF</option>
                <option>Fira Code</option>
                <option>Consolas</option>
              </select>
            </div>
          </section>

          <div className="h-px bg-white/[0.06]" />

          {/* ANIMATION ENGINE & POST-FX */}
          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-slate-400" />
              Animation &amp; Post-FX
            </h3>

            <div className="grid grid-cols-[92px_1fr] items-center gap-2 text-[11px]">
              <span className="text-slate-400">Engine:</span>
              <select value={animationMethod} onChange={(e) => setAnimationMethod(e.target.value)} className="bg-[#161B26] border border-white/[0.08] rounded-md px-2 py-1.5 text-slate-200 outline-none">
                {ANIMATION_ENGINES.map((a) => <option key={a}>{a}</option>)}
              </select>

              <span className="text-slate-400">Easing:</span>
              <select value={easing} onChange={(e) => setEasing(e.target.value)} className="bg-[#161B26] border border-white/[0.08] rounded-md px-2 py-1.5 text-slate-200 outline-none">
                <option>Smooth Step</option>
                <option>Ease Out Expo</option>
                <option>Ease In Out</option>
                <option>Linear</option>
              </select>

              <span className="text-slate-400">Edge Contrast:</span>
              <input type="range" min={0} max={1} step={0.05} value={edgeContrast} onChange={(e) => setEdgeContrast(Number(e.target.value))} className="cg-slider w-full" />

              <span className="text-slate-400">Bloom Glow:</span>
              <input type="range" min={0} max={0.65} step={0.05} value={bloomIntensity} onChange={(e) => setBloomIntensity(Number(e.target.value))} className="cg-slider w-full" />

              <span className="text-slate-400">3D Orbit (°):</span>
              <input type="range" min={0} max={12} step={0.5} value={parallaxOrbit} onChange={(e) => setParallaxOrbit(Number(e.target.value))} className="cg-slider w-full" />

              <span className="text-slate-400">CRT Scanlines:</span>
              <div className="flex justify-end">
                <button onClick={() => setCrtScanlines((v) => !v)} className="w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center" style={{ backgroundColor: crtScanlines ? theme.bright : "#262C3C", justifyContent: crtScanlines ? "flex-end" : "flex-start" }}>
                  <span className="w-3.5 h-3.5 rounded-full bg-white shadow" />
                </button>
              </div>

              <span className="text-slate-400">RGB Split FX:</span>
              <div className="flex justify-end">
                <button onClick={() => setChromaticSplit((v) => !v)} className="w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center" style={{ backgroundColor: chromaticSplit ? theme.bright : "#262C3C", justifyContent: chromaticSplit ? "flex-end" : "flex-start" }}>
                  <span className="w-3.5 h-3.5 rounded-full bg-white shadow" />
                </button>
              </div>
            </div>
          </section>

          <div className="h-px bg-white/[0.06]" />

          {/* CODE PANEL OVERLAY */}
          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5 text-slate-400" />
              Multi-Language Code HUD
            </h3>

            <div className="grid grid-cols-[92px_1fr] items-center gap-2 text-[11px]">
              <span className="text-slate-400">Language:</span>
              <select value={codeLang} onChange={(e) => handleLanguageChange(e.target.value)} className="bg-[#161B26] border border-white/[0.08] rounded-md px-2 py-1.5 text-slate-200 outline-none">
                {Object.keys(LANGUAGE_META).map((l) => <option key={l}>{l}</option>)}
              </select>

              <span className="text-slate-400">File:</span>
              <input type="text" value={codeFile} onChange={(e) => setCodeFile(e.target.value)} className="bg-[#161B26] border border-white/[0.08] rounded-md px-2 py-1.5 text-slate-200 font-mono outline-none" />

              <span className="text-slate-400">Accent Theme:</span>
              <div className="flex items-center gap-1.5">
                <select value={highlightColor} onChange={(e) => setHighlightColor(e.target.value)} className="flex-1 bg-[#161B26] border border-white/[0.08] rounded-md px-2 py-1.5 text-slate-200 outline-none">
                  {Object.keys(THEME_COLORS).map((c) => <option key={c}>{c}</option>)}
                </select>
                <span className="w-5 h-5 rounded border border-white/20 shrink-0" style={{ backgroundColor: theme.hex }} />
              </div>
            </div>
          </section>

          <div className="h-px bg-white/[0.06]" />

          {/* EXPORT PRESETS */}
          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5 text-slate-400" />
              Export Presets
            </h3>

            <div className="grid grid-cols-[92px_1fr] items-center gap-2 text-[11px]">
              <span className="text-slate-400">Format:</span>
              <select value={exportFormat} onChange={(e) => setExportFormat(e.target.value)} className="bg-[#161B26] border border-white/[0.08] rounded-md px-2 py-1.5 text-slate-200 outline-none">
                <option>MP4 (H.264)</option>
                <option>WebM (VP9)</option>
              </select>

              <span className="text-slate-400">Resolution:</span>
              <select value={resolution} onChange={(e) => setResolution(e.target.value)} className="bg-[#161B26] border border-white/[0.08] rounded-md px-2 py-1.5 text-slate-200 outline-none">
                <option>1920x1080 (16:9)</option>
                <option>2560x1440 (16:9)</option>
                <option>1280x720 (16:9)</option>
              </select>

              <span className="text-slate-400">Frame Rate:</span>
              <select value={fps} onChange={(e) => setFps(Number(e.target.value))} className="bg-[#161B26] border border-white/[0.08] rounded-md px-2 py-1.5 text-slate-200 outline-none">
                <option value={60}>60 FPS</option>
                <option value={30}>30 FPS</option>
                <option value={24}>24 FPS</option>
              </select>
            </div>
          </section>

          <button
            onClick={handleExportVideo}
            className="mt-auto w-full py-2.5 rounded-lg text-xs font-bold tracking-wide text-white flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.98]"
            style={{ background: `linear-gradient(135deg, ${theme.bright}, ${theme.hex})`, boxShadow: `0 4px 20px rgba(${theme.rgb.join(",")}, 0.35)` }}
          >
            <Download className="w-4 h-4" />
            <span>GENERATE &amp; EXPORT CODE VIDEO</span>
          </button>
        </aside>
      </div>

      {/* STATUS BAR */}
      <footer className="h-7 shrink-0 bg-[#0C0E14] border-t border-white/[0.07] px-4 flex items-center justify-between text-[11px] font-mono text-slate-400">
        <div className="flex items-center gap-3 truncate">
          <span>{isPlaying ? `Rendering ${currentFrame}/${totalFrames}` : `Paused (${currentFrame}/${totalFrames})`}</span>
          <span className="text-slate-600">|</span>
          <span>Engine: {animationMethod}</span>
          <span className="text-slate-600">|</span>
          <span>HUD: {codeLang}</span>
        </div>
        <div className="shrink-0">
          Python {backendStatus.pythonVersion}:{" "}
          <span style={{ color: backendStatus.connected ? theme.bright : "#94A3B8" }}>
            {backendStatus.connected ? (backendStatus.aiDepth ? "Connected (Depth Anything V2)" : "Connected") : "Standalone HD Preview"}
          </span>
        </div>
      </footer>

      {/* EXPORT MODAL */}
      {exportState.open && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#121620] border border-white/10 rounded-xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                {exportState.status === "rendering" && <Loader2 className="w-4 h-4 animate-spin text-rose-400" />}
                {exportState.status === "completed" && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                <span>HD Code Video Export</span>
              </h4>
              <button onClick={() => setExportState((s) => ({ ...s, open: false }))} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-xs text-slate-300">{exportState.message}</p>
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] font-mono text-slate-400">
                <span>Frame {exportState.frame} / {exportState.total}</span>
                <span>{exportState.percent}%</span>
              </div>
              <div className="w-full h-2 bg-[#1E2432] rounded-full overflow-hidden">
                <div className="h-full transition-all duration-200" style={{ width: `${exportState.percent}%`, backgroundColor: theme.bright }} />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              {exportState.status === "completed" && exportState.downloadUrl && (
                <a href={exportState.downloadUrl} download={`CodeGlyph_v3_${Date.now()}.${backendStatus.connected ? "mp4" : "webm"}`} className="px-4 py-1.5 rounded-md text-xs font-semibold text-white flex items-center gap-1.5" style={{ backgroundColor: theme.hex }}>
                  <Download className="w-3.5 h-3.5" />
                  Download Video
                </a>
              )}
              <button onClick={() => setExportState((s) => ({ ...s, open: false }))} className="px-3.5 py-1.5 rounded-md bg-[#1E2432] hover:bg-[#272F42] text-xs text-slate-200">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
