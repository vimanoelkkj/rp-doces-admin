import { useChristmasMotion } from "./useChristmasMotion";
import "./christmas.css";

interface SegmentConfig {
  id: string;
  desktopOnly?: boolean;
  bulbs: readonly ["gold" | "red" | "green" | "pearl", "gold" | "red" | "green" | "pearl", "gold" | "red" | "green" | "pearl"];
  baseDelay: number;
}

const LIGHT_SEGMENTS: readonly SegmentConfig[] = [
  { id: "seg-1", bulbs: ["gold", "red", "pearl"], baseDelay: 0 },
  { id: "seg-2", desktopOnly: true, bulbs: ["green", "gold", "red"], baseDelay: 0.6 },
  { id: "seg-3", bulbs: ["pearl", "green", "gold"], baseDelay: 1.2 },
  { id: "seg-4", desktopOnly: true, bulbs: ["red", "pearl", "green"], baseDelay: 0.3 },
  { id: "seg-5", bulbs: ["gold", "red", "pearl"], baseDelay: 0.9 },
  { id: "seg-6", desktopOnly: true, bulbs: ["green", "gold", "red"], baseDelay: 1.5 },
  { id: "seg-7", bulbs: ["pearl", "green", "gold"], baseDelay: 0.4 },
  { id: "seg-8", desktopOnly: true, bulbs: ["red", "pearl", "gold"], baseDelay: 1.1 }
];

const BULB_SLOTS = [1, 2, 3] as const;

/**
 * Acúmulo suave de neve e cordão de luzes natalinas na borda inferior do cabeçalho.
 */
export default function ChristmasHeaderDecor() {
  const { isPaused } = useChristmasMotion();

  return (
    <div
      className="christmas-header-decor"
      data-christmas-paused={isPaused ? "true" : undefined}
      aria-hidden="true"
    >
      {/* Acúmulo orgânico de neve na base do header, com saliências e espessuras variadas */}
      <svg
        className="christmas-snow-ledge"
        viewBox="0 0 1440 30"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <path
          className="christmas-snow-ledge__fill"
          d="M0 0H1440V11.5C1414 15.8 1392 21.5 1362 19.6C1334 17.8 1318 10.2 1288 10.8C1258 11.4 1236 22.8 1204 21.2C1174 19.7 1154 11.8 1126 11.4C1098 11 1078 16.5 1046 15.4C1016 14.3 996 7.4 962 8.2C928 9 908 23.2 872 22.4C840 21.7 822 12.6 792 12.2C762 11.8 742 18.6 710 17.6C678 16.6 660 8.8 626 9.4C592 10 572 21.8 538 20.4C508 19.1 488 10.6 456 10.8C426 11 404 17.4 374 16.6C344 15.8 322 7.2 288 8.6C254 10 232 23.6 196 22.2C164 21 144 12.4 112 12.8C80 13.2 58 19.4 30 16.8C16 15.5 7 13.2 0 11.8V0Z"
        />
        <path
          className="christmas-snow-ledge__highlight"
          d="M0 0H1440V6.5C1388 10.2 1336 6.4 1284 8.2C1226 10.2 1168 6.8 1110 8.6C1046 10.6 984 5.8 920 7.8C856 9.8 794 6.6 732 8.8C668 11 606 6.2 544 8.2C480 10.3 418 6.8 354 8.4C290 10 226 6.4 162 8.6C102 10.6 48 7.2 0 6.8V0Z"
        />
        <path
          className="christmas-snow-ledge__rim"
          d="M0 11.8C7 13.2 16 15.5 30 16.8C58 19.4 80 13.2 112 12.8C144 12.4 164 21 196 22.2C232 23.6 254 10 288 8.6C322 7.2 344 15.8 374 16.6C404 17.4 426 11 456 10.8C488 10.6 508 19.1 538 20.4C572 21.8 592 10 626 9.4C660 8.8 678 16.6 710 17.6C742 18.6 762 11.8 792 12.2C822 12.6 840 21.7 872 22.4C908 23.2 928 9 962 8.2C996 7.4 1016 14.3 1046 15.4C1078 16.5 1098 11 1126 11.4C1154 11.8 1174 19.7 1204 21.2C1236 22.8 1258 11.4 1288 10.8C1318 10.2 1334 17.8 1362 19.6C1392 21.5 1414 15.8 1440 11.5"
        />
      </svg>

      {/* Cordão de luzes natalinas */}
      <div className="christmas-lights-track">
        {LIGHT_SEGMENTS.map(seg => (
          <div
            key={seg.id}
            className={`christmas-light-seg ${seg.desktopOnly ? "christmas-light-seg--desktop-only" : ""}`}
          >
            <svg
              className="christmas-light-wire"
              viewBox="0 0 180 18"
              preserveAspectRatio="none"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M0 2 Q 90 15 180 2" />
            </svg>
            {BULB_SLOTS.map(slot => {
              const tone = seg.bulbs[slot - 1];
              return (
                <span
                  key={`${seg.id}-slot-${slot}`}
                  className={`christmas-bulb christmas-bulb--${slot} christmas-bulb--${tone}`}
                  style={
                    {
                      "--bulb-delay": `${(seg.baseDelay + (slot - 1) * 0.45).toFixed(2)}s`,
                      "--bulb-duration": `${(3.6 + ((slot - 1) % 3) * 0.55).toFixed(2)}s`
                    } as React.CSSProperties
                  }
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
