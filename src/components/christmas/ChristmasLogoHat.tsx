import { useChristmasMotion } from "./useChristmasMotion";
import "./christmas.css";

/**
 * Gorro de Papai Noel decorativo posicionado sobre o ícone do logotipo.
 */
export default function ChristmasLogoHat() {
  const { isPaused } = useChristmasMotion();

  return (
    <svg
      className="christmas-logo-hat"
      data-christmas-paused={isPaused ? "true" : undefined}
      width="29"
      height="24"
      viewBox="0 0 28 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {/* Corpo do gorro em vermelho bordô elegante */}
      <path
        d="M5 17C5.4 10.6 9.8 5.4 16.4 4.8C19.8 4.5 22.8 6.4 24.4 9.1C22.4 8.7 20.5 9.1 19 10.6C18.2 11.4 18.8 14 19 16.8L5 17Z"
        fill="#B93F3B"
      />
      <path
        d="M6.8 16.2C7.4 11.2 10.8 7.2 15.6 6.4C17.8 6.1 19.8 6.6 21.4 7.7C19.5 7.4 17.5 8.1 16.2 9.4"
        stroke="#D45D57"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Aba macia creme */}
      <rect x="3" y="15.2" width="17.2" height="4.8" rx="2.4" fill="#FAF6F0" />
      <rect
        x="3.4"
        y="15.6"
        width="16.4"
        height="4"
        rx="2"
        stroke="#E4D6C8"
        strokeWidth="0.75"
      />
      {/* Pompom */}
      <circle cx="24.3" cy="9.4" r="2.7" fill="#FAF6F0" stroke="#E4D6C8" strokeWidth="0.7" />
    </svg>
  );
}
