import { useEffect, useMemo, useState } from "react";
import "./TinyRpgSpriteDemo.css";

const TILE = 100;
const ALPHA_THRESHOLD = 16;
const STORAGE_KEY = "tiny-rpg-tuning";

type Role = "bat" | "slime" | "mounted" | "infantry";

const ROLE_DEFAULT_HEIGHT: Record<Role, number> = {
  bat: 18,
  slime: 28,
  mounted: 45,
  infantry: 32,
};

// Ordering for the gameplay preview strip — matches the sliding armor window
// concept, then specials, then currently-unused sprites at the end.
const PREVIEW_ORDER = [
  "Skeleton",
  "Armored Skeleton",
  "Greatsword Skeleton",
  "Orc",
  "Armored Orc",
  "Elite Orc",
  "Soldier",
  "Swordsman",
  "Knight",
  "Knight Templar",
  "Armored Axeman",
  "Bat",
  "Slime",
  "Orc rider",
  "Lancer",
  // unused
  "Archer",
  "Skeleton Archer",
  "Necromancer",
  "Priest",
  "Wizard",
  "Werewolf",
  "Werebear",
];

type SpriteAnalysis = {
  file: string;
  displayName: string;
  role: Role;
  src: string;
  frameCount: number;
  imgWidth: number;
  imgHeight: number;
  bbox: { x: number; y: number; w: number; h: number };
  loaded: boolean;
  error?: string;
};

// Import all walk/flying spritesheets as URLs. Vite resolves these at build time.
const spriteModules = import.meta.glob<{ default: string }>(
  "../assets/enemies/tiny-rpg/*.png",
  { eager: true },
);

function inferRole(displayName: string): Role {
  const n = displayName.toLowerCase();
  if (n === "bat") return "bat";
  if (n === "slime") return "slime";
  if (n.includes("rider") || n.includes("lancer")) return "mounted";
  return "infantry";
}

function computeUnionBBox(img: HTMLImageElement, frameCount: number) {
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, img.width, img.height).data;

  let minX = TILE,
    minY = TILE,
    maxX = -1,
    maxY = -1;

  for (let f = 0; f < frameCount; f++) {
    const xOff = f * TILE;
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const idx = ((y * img.width) + (xOff + x)) * 4;
        if (data[idx + 3] > ALPHA_THRESHOLD) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  }

  if (maxX < 0) return { x: 0, y: 0, w: TILE, h: TILE };
  return {
    x: minX,
    y: minY,
    w: maxX - minX + 1,
    h: maxY - minY + 1,
  };
}

function analyzeSprite(file: string, src: string): Promise<SpriteAnalysis> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const frameCount = Math.round(img.width / TILE);
      const displayName = file
        .replace(/_(Walk|Flying)(01|02)?\.png$/, "")
        .replace(/_/g, " ");
      try {
        const bbox = computeUnionBBox(img, frameCount);
        resolve({
          file,
          displayName,
          role: inferRole(displayName),
          src,
          frameCount,
          imgWidth: img.width,
          imgHeight: img.height,
          bbox,
          loaded: true,
        });
      } catch (e) {
        resolve({
          file,
          displayName,
          role: inferRole(displayName),
          src,
          frameCount,
          imgWidth: img.width,
          imgHeight: img.height,
          bbox: { x: 0, y: 0, w: TILE, h: TILE },
          loaded: false,
          error: String(e),
        });
      }
    };
    img.onerror = () => {
      resolve({
        file,
        displayName: file,
        role: "infantry",
        src,
        frameCount: 0,
        imgWidth: 0,
        imgHeight: 0,
        bbox: { x: 0, y: 0, w: TILE, h: TILE },
        loaded: false,
        error: "failed to load",
      });
    };
    img.src = src;
  });
}

interface AnimatedSpriteProps {
  analysis: SpriteAnalysis;
  displayHeight: number;
  frameIndex: number;
}

// Renders the tight-cropped bbox at a given display height. Feet sit at the
// bottom edge of the box (align with `align-items: flex-end` in the container).
function AnimatedSprite({
  analysis,
  displayHeight,
  frameIndex,
}: AnimatedSpriteProps) {
  const { src, bbox, frameCount, imgWidth, imgHeight } = analysis;
  const scale = displayHeight / bbox.h;
  const displayW = Math.round(bbox.w * scale);
  const displayH = Math.round(bbox.h * scale);

  const frame = frameCount > 0 ? frameIndex % frameCount : 0;
  const srcX = frame * TILE + bbox.x;
  const srcY = bbox.y;

  const bgW = Math.round(imgWidth * scale);
  const bgH = Math.round(imgHeight * scale);

  return (
    <div
      className="tiny-rpg-frame"
      style={{
        width: `${displayW}px`,
        height: `${displayH}px`,
        backgroundImage: `url(${src})`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${bgW}px ${bgH}px`,
        backgroundPosition: `-${Math.round(srcX * scale)}px -${Math.round(srcY * scale)}px`,
        imageRendering: "pixelated",
      }}
    />
  );
}

const TinyRpgSpriteDemo: React.FC = () => {
  const [analyses, setAnalyses] = useState<SpriteAnalysis[]>([]);
  const [frameIndex, setFrameIndex] = useState(0);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [copied, setCopied] = useState(false);
  const [previewBaseline, setPreviewBaseline] = useState(60);

  const spriteEntries = useMemo(() => {
    return Object.entries(spriteModules)
      .map(([path, mod]) => ({
        file: path.split("/").pop() ?? path,
        src: mod.default,
      }))
      .sort((a, b) => a.file.localeCompare(b.file));
  }, []);

  // Load persisted tuning
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setHeights(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  // Persist tuning
  useEffect(() => {
    if (Object.keys(heights).length === 0) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(heights));
    } catch {
      // ignore
    }
  }, [heights]);

  useEffect(() => {
    let cancelled = false;
    Promise.all(spriteEntries.map((e) => analyzeSprite(e.file, e.src))).then(
      (results) => {
        if (cancelled) return;
        setAnalyses(results);
        setHeights((prev) => {
          const next = { ...prev };
          for (const a of results) {
            if (next[a.displayName] === undefined) {
              next[a.displayName] = ROLE_DEFAULT_HEIGHT[a.role];
            }
          }
          return next;
        });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [spriteEntries]);

  // Global walk cycle. Each sprite mods frameIndex by its own count.
  useEffect(() => {
    const iv = setInterval(() => {
      setFrameIndex((i) => i + 1);
    }, 130);
    return () => clearInterval(iv);
  }, []);

  const byName = useMemo(() => {
    const map: Record<string, SpriteAnalysis> = {};
    for (const a of analyses) map[a.displayName] = a;
    return map;
  }, [analyses]);

  const previewSprites = useMemo(() => {
    const seen = new Set<string>();
    const list: SpriteAnalysis[] = [];
    for (const name of PREVIEW_ORDER) {
      const a = byName[name];
      if (a) {
        list.push(a);
        seen.add(name);
      }
    }
    for (const a of analyses) {
      if (!seen.has(a.displayName)) list.push(a);
    }
    return list;
  }, [byName, analyses]);

  const configJson = useMemo(() => {
    const obj: Record<
      string,
      {
        file: string;
        role: Role;
        frameCount: number;
        srcRect: [number, number, number, number];
        displayHeight: number;
      }
    > = {};
    for (const a of analyses) {
      obj[a.displayName] = {
        file: a.file,
        role: a.role,
        frameCount: a.frameCount,
        srcRect: [a.bbox.x, a.bbox.y, a.bbox.w, a.bbox.h],
        displayHeight: heights[a.displayName] ?? ROLE_DEFAULT_HEIGHT[a.role],
      };
    }
    return JSON.stringify(obj, null, 2);
  }, [analyses, heights]);

  const resetAll = () => {
    setHeights(
      Object.fromEntries(
        analyses.map((a) => [a.displayName, ROLE_DEFAULT_HEIGHT[a.role]]),
      ),
    );
  };

  return (
    <div className="tiny-rpg-demo">
      <div className="tiny-rpg-header">
        <h1>Tiny RPG sprite tuning</h1>
        <p>
          Tune each sprite's <code>displayHeight</code> below. The preview
          strip at the top shows every sprite side-by-side with feet aligned
          to a shared baseline — that's the in-game look. Tuning persists in
          localStorage.
        </p>
      </div>

      <section className="tiny-rpg-preview">
        <div className="tiny-rpg-preview-header">
          <h2>Gameplay preview (feet aligned)</h2>
          <label className="tiny-rpg-slider">
            baseline row height:
            <input
              type="range"
              min="30"
              max="120"
              value={previewBaseline}
              onChange={(e) => setPreviewBaseline(Number(e.target.value))}
            />
            <span>{previewBaseline}px</span>
          </label>
          <button onClick={resetAll} className="tiny-rpg-reset">
            reset heights to role defaults
          </button>
        </div>
        <div
          className="tiny-rpg-preview-strip"
          style={{ height: `${previewBaseline}px` }}
        >
          {previewSprites.map((a) => (
            <div key={a.file} className="tiny-rpg-preview-cell">
              <AnimatedSprite
                analysis={a}
                displayHeight={heights[a.displayName] ?? ROLE_DEFAULT_HEIGHT[a.role]}
                frameIndex={frameIndex}
              />
            </div>
          ))}
        </div>
        <div className="tiny-rpg-preview-labels">
          {previewSprites.map((a) => (
            <div key={a.file} className="tiny-rpg-preview-label">
              {a.displayName}
            </div>
          ))}
        </div>
      </section>

      <section className="tiny-rpg-tuning">
        <h2>Per-sprite tuning</h2>
        {analyses.length === 0 && <p>loading…</p>}

        <div className="tiny-rpg-grid-header">
          <div>sprite</div>
          <div>raw tile</div>
          <div>cropped bbox</div>
          <div>at current height</div>
          <div>bbox / stats</div>
          <div>height</div>
        </div>

        {analyses.map((a) => {
          const h = heights[a.displayName] ?? ROLE_DEFAULT_HEIGHT[a.role];
          const scale = h / a.bbox.h;
          return (
            <div key={a.file} className="tiny-rpg-row">
              <div className="tiny-rpg-name">
                <div className="tiny-rpg-name-title">{a.displayName}</div>
                <div className="tiny-rpg-name-file">{a.file}</div>
                <div className="tiny-rpg-name-role">
                  role: <span className={`role-${a.role}`}>{a.role}</span> ·{" "}
                  {a.frameCount} frames
                </div>
              </div>

              <div className="tiny-rpg-cell">
                <img
                  src={a.src}
                  alt={a.displayName}
                  style={{
                    height: "100px",
                    width: "100px",
                    objectFit: "none",
                    objectPosition: `-${(frameIndex % Math.max(1, a.frameCount)) * TILE}px 0`,
                    imageRendering: "pixelated",
                  }}
                />
              </div>

              <div className="tiny-rpg-cell">
                <AnimatedSprite
                  analysis={a}
                  displayHeight={100}
                  frameIndex={frameIndex}
                />
              </div>

              <div className="tiny-rpg-cell">
                <AnimatedSprite
                  analysis={a}
                  displayHeight={h}
                  frameIndex={frameIndex}
                />
              </div>

              <div className="tiny-rpg-config">
                <div>
                  bbox: [{a.bbox.x}, {a.bbox.y}] {a.bbox.w}×{a.bbox.h}
                </div>
                <div>
                  render: {Math.round(a.bbox.w * scale)}×{Math.round(a.bbox.h * scale)}
                </div>
                <div>scale: {scale.toFixed(2)}×</div>
              </div>

              <div className="tiny-rpg-height-input">
                <input
                  type="number"
                  min="10"
                  max="80"
                  value={h}
                  onChange={(e) =>
                    setHeights((prev) => ({
                      ...prev,
                      [a.displayName]: Number(e.target.value),
                    }))
                  }
                />
                <input
                  type="range"
                  min="10"
                  max="80"
                  value={h}
                  onChange={(e) =>
                    setHeights((prev) => ({
                      ...prev,
                      [a.displayName]: Number(e.target.value),
                    }))
                  }
                />
              </div>
            </div>
          );
        })}
      </section>

      <section className="tiny-rpg-config-dump">
        <div className="tiny-rpg-config-dump-header">
          <h2>Config dump</h2>
          <button
            onClick={() => {
              navigator.clipboard.writeText(configJson);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? "copied ✓" : "copy JSON"}
          </button>
        </div>
        <pre>{configJson}</pre>
      </section>
    </div>
  );
};

export default TinyRpgSpriteDemo;
