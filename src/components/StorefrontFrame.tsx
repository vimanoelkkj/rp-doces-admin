import type { ReactNode } from "react";
import Header from "./Header";
import StorefrontWave from "./StorefrontWave";
import "./StorefrontFrame.css";

interface StorefrontFrameProps {
  children: ReactNode;
  className?: string;
  headerVariant?: "storefront" | "admin";
  decor?: ReactNode;
}

export default function StorefrontFrame({
  children,
  className = "",
  headerVariant = "storefront",
  decor
}: StorefrontFrameProps) {
  return (
    <div className={`storefront-frame ${className}`.trim()}>
      <StorefrontWave />
      {decor}

      <Header variant={headerVariant} />
      <div className="storefront-frame__scroll">{children}</div>
    </div>
  );
}
