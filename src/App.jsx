import { useState, useRef, useCallback, useEffect } from "react";
import { GradientWaveText } from "@/components/ui/gradient-wave-text";
import { RichButton } from "@/components/ui/rich-button";
import { CopyButton } from "@/components/ui/copy-button";
import { ShimmerText } from "@/components/ui/shimmer-text";
import {
    convertImageToAscii,
    CHAR_SETS,
    suggestWidth,
} from "@/lib/ascii-converter";
import {
    Upload,
    ImageIcon,
    Download,
    SlidersHorizontal,
    RefreshCw,
    Sparkles,
    ChevronDown,
    ChevronUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

const DEFAULT_OPTIONS = {
    width: 100,
    charSet: "standard",
    customChars: "",
    invert: false,
    contrast: 1.2,
    color: false,
};

export default function App() {
    const [image, setImage] = useState(null); // { src, name, img }
    const [ascii, setAscii] = useState("");
    const [options, setOptions] = useState(DEFAULT_OPTIONS);
    const [isDragging, setIsDragging] = useState(false);
    const [isConverting, setIsConverting] = useState(false);
    const [showControls, setShowControls] = useState(true);
    const [colorRows, setColorRows] = useState([]);

    const fileInputRef = useRef(null);
    const asciiRef = useRef(null);
    const dropZoneRef = useRef(null);

    // Convert whenever image or options change
    useEffect(() => {
        if (!image?.img) return;

        setIsConverting(true);
        // Use a tiny timeout so the UI re-renders (shows "converting") before the CPU-heavy work
        const timer = setTimeout(() => {
            try {
                const result = convertImageToAscii(image.img, options);
                setAscii(result.ascii);
                setColorRows(result.colorRows);
            } catch (err) {
                console.error("Conversion error:", err);
            } finally {
                setIsConverting(false);
            }
        }, 30);

        return () => clearTimeout(timer);
    }, [image, options]);

    const loadImageFromFile = useCallback((file) => {
        if (!file || !file.type.startsWith("image/")) return;

        const src = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            const suggestedWidth = suggestWidth(img, 150);
            setOptions((prev) => ({ ...prev, width: suggestedWidth }));
            setImage({ src, name: file.name, img });
        };
        img.src = src;
    }, []);

    const handleFileChange = useCallback(
        (e) => {
            const file = e.target.files?.[0];
            if (file) loadImageFromFile(file);
            e.target.value = "";
        },
        [loadImageFromFile],
    );

    const handleDrop = useCallback(
        (e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) loadImageFromFile(file);
        },
        [loadImageFromFile],
    );

    const handleDragOver = useCallback((e) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e) => {
        if (!dropZoneRef.current?.contains(e.relatedTarget)) {
            setIsDragging(false);
        }
    }, []);

    const handleDownload = useCallback(() => {
        if (!ascii) return;
        const blob = new Blob([ascii], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `ascii-${image?.name?.replace(/\.[^.]+$/, "") ?? "art"}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    }, [ascii, image]);

    const handleReset = useCallback(() => {
        setImage(null);
        setAscii("");
        setColorRows([]);
        setOptions(DEFAULT_OPTIONS);
    }, []);

    const updateOption = (key, value) =>
        setOptions((prev) => ({ ...prev, [key]: value }));

    const charSetKeys = Object.keys(CHAR_SETS);

    // Compute font size so the ascii art fits within the container
    const asciiLines = ascii.split("\n");
    const maxLineLen = asciiLines.reduce((m, l) => Math.max(m, l.length), 0);

    return (
        <div className="dark min-h-screen bg-[oklch(0.10_0_0)] text-white font-sans flex flex-col">
            {/* ─── Header ────────────────────────────────────────────── */}
            <header className="w-full border-b border-white/10 py-6 px-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="size-9 rounded-xl bg-white/10 flex items-center justify-center">
                        <Sparkles className="size-5 text-white/80" />
                    </div>
                    <div className="h-12 flex items-center overflow-hidden">
                        <GradientWaveText
                            className="text-3xl font-bold tracking-tight"
                            repeat
                            speed={0.4}
                            customColors={[
                                "#a78bfa",
                                "#818cf8",
                                "#60a5fa",
                                "#34d399",
                                "#fbbf24",
                            ]}
                        >
                            Image → ASCII
                        </GradientWaveText>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <ShimmerText
                        className="text-xs text-white/40 hidden sm:block"
                        variant="slate"
                        duration={2}
                        delay={2}
                    >
                        Powered by Spell UI
                    </ShimmerText>
                    {image && (
                        <RichButton
                            color="zinc"
                            size="sm"
                            onClick={handleReset}
                        >
                            <RefreshCw className="size-3.5" />
                            Reset
                        </RichButton>
                    )}
                </div>
            </header>

            {/* ─── Main ──────────────────────────────────────────────── */}
            <main className="flex-1 flex flex-col lg:flex-row gap-0 overflow-hidden">
                {/* ── Left panel: upload + controls ── */}
                <aside className="lg:w-80 xl:w-96 border-r border-white/10 flex flex-col shrink-0">
                    {/* Upload zone */}
                    <div className="p-5 border-b border-white/10">
                        <div
                            ref={dropZoneRef}
                            onDrop={handleDrop}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onClick={() => fileInputRef.current?.click()}
                            className={cn(
                                "relative cursor-pointer rounded-2xl border-2 border-dashed transition-all duration-200 flex flex-col items-center justify-center gap-3 py-8 px-4 text-center select-none",
                                isDragging
                                    ? "border-violet-400 bg-violet-400/10 scale-[0.99]"
                                    : "border-white/20 hover:border-white/40 bg-white/[0.03] hover:bg-white/[0.06]",
                            )}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleFileChange}
                            />
                            {image ? (
                                <>
                                    <div className="w-full max-h-36 overflow-hidden rounded-xl">
                                        <img
                                            src={image.src}
                                            alt={image.name}
                                            className="w-full h-full object-contain rounded-xl"
                                        />
                                    </div>
                                    <p className="text-xs text-white/50 truncate max-w-full px-2">
                                        {image.name}
                                    </p>
                                    <p className="text-xs text-violet-400/80">
                                        Click or drop to replace
                                    </p>
                                </>
                            ) : (
                                <>
                                    <div className="size-14 rounded-2xl bg-white/10 flex items-center justify-center">
                                        <ImageIcon className="size-7 text-white/50" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-white/80 text-sm">
                                            Drop an image here
                                        </p>
                                        <p className="text-xs text-white/40 mt-1">
                                            PNG, JPG, WEBP, GIF…
                                        </p>
                                    </div>
                                    <RichButton color="purple" size="sm">
                                        <Upload className="size-3.5" />
                                        Choose file
                                    </RichButton>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Controls toggle */}
                    <button
                        onClick={() => setShowControls((v) => !v)}
                        className="flex items-center justify-between px-5 py-3 text-xs font-semibold uppercase tracking-widest text-white/40 hover:text-white/70 transition-colors border-b border-white/10"
                    >
                        <span className="flex items-center gap-2">
                            <SlidersHorizontal className="size-3.5" />
                            Options
                        </span>
                        {showControls ? (
                            <ChevronUp className="size-3.5" />
                        ) : (
                            <ChevronDown className="size-3.5" />
                        )}
                    </button>

                    {/* Controls body */}
                    {showControls && (
                        <div className="flex-1 overflow-y-auto p-5 space-y-5">
                            {/* Width */}
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="text-xs font-medium text-white/60">
                                        Width (columns)
                                    </label>
                                    <span className="text-xs font-mono text-violet-400">
                                        {options.width}
                                    </span>
                                </div>
                                <input
                                    type="range"
                                    min={20}
                                    max={220}
                                    step={2}
                                    value={options.width}
                                    onChange={(e) =>
                                        updateOption(
                                            "width",
                                            Number(e.target.value),
                                        )
                                    }
                                    className="w-full accent-violet-500 cursor-pointer"
                                />
                                <div className="flex justify-between text-[10px] text-white/25 mt-1">
                                    <span>20</span>
                                    <span>220</span>
                                </div>
                            </div>

                            {/* Contrast */}
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="text-xs font-medium text-white/60">
                                        Contrast
                                    </label>
                                    <span className="text-xs font-mono text-violet-400">
                                        {options.contrast.toFixed(1)}×
                                    </span>
                                </div>
                                <input
                                    type="range"
                                    min={0.5}
                                    max={3}
                                    step={0.1}
                                    value={options.contrast}
                                    onChange={(e) =>
                                        updateOption(
                                            "contrast",
                                            Number(e.target.value),
                                        )
                                    }
                                    className="w-full accent-violet-500 cursor-pointer"
                                />
                                <div className="flex justify-between text-[10px] text-white/25 mt-1">
                                    <span>0.5×</span>
                                    <span>3×</span>
                                </div>
                            </div>

                            {/* Character set */}
                            <div>
                                <label className="text-xs font-medium text-white/60 block mb-2">
                                    Character set
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    {charSetKeys.map((key) => (
                                        <button
                                            key={key}
                                            onClick={() => {
                                                updateOption("charSet", key);
                                                updateOption("customChars", "");
                                            }}
                                            className={cn(
                                                "px-3 py-2 rounded-lg text-xs font-medium capitalize border transition-all",
                                                options.charSet === key &&
                                                    !options.customChars
                                                    ? "border-violet-500 bg-violet-500/20 text-violet-300"
                                                    : "border-white/10 bg-white/5 text-white/50 hover:text-white/80 hover:border-white/25",
                                            )}
                                        >
                                            {key}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Custom chars */}
                            <div>
                                <label className="text-xs font-medium text-white/60 block mb-2">
                                    Custom characters{" "}
                                    <span className="text-white/30">
                                        (dark → light)
                                    </span>
                                </label>
                                <input
                                    type="text"
                                    placeholder={`e.g. ${CHAR_SETS.standard}`}
                                    value={options.customChars}
                                    onChange={(e) =>
                                        updateOption(
                                            "customChars",
                                            e.target.value,
                                        )
                                    }
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white/80 placeholder:text-white/25 focus:outline-none focus:border-violet-500 transition-colors"
                                />
                            </div>

                            {/* Invert */}
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-medium text-white/60">
                                    Invert brightness
                                </label>
                                <button
                                    onClick={() =>
                                        updateOption("invert", !options.invert)
                                    }
                                    className={cn(
                                        "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
                                        options.invert
                                            ? "bg-violet-500"
                                            : "bg-white/15",
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "inline-block size-3.5 rounded-full bg-white shadow transition-transform",
                                            options.invert
                                                ? "translate-x-4"
                                                : "translate-x-0.5",
                                        )}
                                    />
                                </button>
                            </div>

                            {/* Color mode */}
                            <div className="flex items-center justify-between">
                                <div>
                                    <label className="text-xs font-medium text-white/60 block">
                                        Color mode
                                    </label>
                                    <span className="text-[10px] text-white/30">
                                        Colorize each character
                                    </span>
                                </div>
                                <button
                                    onClick={() =>
                                        updateOption("color", !options.color)
                                    }
                                    className={cn(
                                        "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
                                        options.color
                                            ? "bg-violet-500"
                                            : "bg-white/15",
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "inline-block size-3.5 rounded-full bg-white shadow transition-transform",
                                            options.color
                                                ? "translate-x-4"
                                                : "translate-x-0.5",
                                        )}
                                    />
                                </button>
                            </div>

                            {/* Action buttons */}
                            {ascii && (
                                <div className="flex gap-2 pt-2">
                                    <RichButton
                                        color="emerald"
                                        size="sm"
                                        className="flex-1"
                                        onClick={handleDownload}
                                    >
                                        <Download className="size-3.5" />
                                        Download .txt
                                    </RichButton>
                                </div>
                            )}
                        </div>
                    )}
                </aside>

                {/* ── Right panel: ASCII output ── */}
                <section className="flex-1 flex flex-col overflow-hidden bg-[oklch(0.08_0_0)]">
                    {/* Output toolbar */}
                    <div className="flex items-center justify-between px-5 py-3 border-b border-white/10 shrink-0">
                        <div className="flex items-center gap-3">
                            <span className="text-xs text-white/40">
                                {ascii
                                    ? `${options.width} × ${asciiLines.length} chars`
                                    : "No output yet"}
                            </span>
                            {isConverting && (
                                <span className="text-xs text-violet-400 animate-pulse">
                                    Converting…
                                </span>
                            )}
                        </div>
                        {ascii && (
                            <div className="flex items-center gap-2">
                                <CopyButton
                                    value={ascii}
                                    size="sm"
                                    className="text-white/50 hover:text-white/90 hover:bg-white/10 rounded-md"
                                />
                            </div>
                        )}
                    </div>

                    {/* ASCII canvas */}
                    <div
                        ref={asciiRef}
                        className="flex-1 overflow-auto p-4 md:p-6"
                    >
                        {!image && !ascii && (
                            <div className="h-full flex flex-col items-center justify-center gap-4 text-center select-none">
                                <div className="size-20 rounded-3xl bg-white/5 flex items-center justify-center">
                                    <Sparkles className="size-10 text-white/20" />
                                </div>
                                <div>
                                    <p className="text-white/30 text-lg font-medium">
                                        Upload an image to begin
                                    </p>
                                    <p className="text-white/20 text-sm mt-1">
                                        Drag & drop or click the panel on the
                                        left
                                    </p>
                                </div>
                                {/* decorative ASCII preview */}
                                <pre className="text-[6px] leading-[1] text-white/10 font-mono mt-4 select-none pointer-events-none hidden md:block">
                                    {[
                                        "@@@@@#######SSSSS%%%%%?????*****+++++;;;;;:::::,,,,,....     ",
                                        "@@@@@#######SSSSS%%%%%?????*****+++++;;;;;:::::,,,,,....     ",
                                        "####SSSSS%%%%%?????*****+++++;;",
                                        "@@@@@#######SSSSS%%%%%?????*****+++++;;;;;:::::,,,,,....     ",
                                        "@####SSSSS%%%%%?????*****+++++;",
                                        "@@@@@#######SSSSS%%%%%?????*****+++++;;;;;:::::,,,,,....     ",
                                    ].join("\n")}
                                </pre>
                            </div>
                        )}

                        {image && isConverting && !ascii && (
                            <div className="h-full flex items-center justify-center">
                                <div className="text-center">
                                    <div className="inline-block size-10 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin mb-3" />
                                    <p className="text-white/40 text-sm">
                                        Rendering…
                                    </p>
                                </div>
                            </div>
                        )}

                        {ascii &&
                            (options.color && colorRows.length > 0 ? (
                                // Color mode: render each character with its color
                                <pre
                                    className="font-mono leading-none select-all"
                                    style={{
                                        fontSize: `${Math.max(4, Math.min(14, Math.floor(900 / maxLineLen)))}px`,
                                        letterSpacing: "0.05em",
                                    }}
                                >
                                    {colorRows.map((row, ri) => (
                                        <span key={ri} className="block">
                                            {row.map((col, ci) => (
                                                <span
                                                    key={ci}
                                                    style={{ color: col }}
                                                >
                                                    {asciiLines[ri]?.[ci] ??
                                                        " "}
                                                </span>
                                            ))}
                                        </span>
                                    ))}
                                </pre>
                            ) : (
                                // Monochrome mode
                                <pre
                                    className="font-mono leading-none text-green-400/90 select-all whitespace-pre"
                                    style={{
                                        fontSize: `${Math.max(4, Math.min(14, Math.floor(900 / maxLineLen)))}px`,
                                        letterSpacing: "0.05em",
                                    }}
                                >
                                    {ascii}
                                </pre>
                            ))}
                    </div>
                </section>
            </main>
        </div>
    );
}
