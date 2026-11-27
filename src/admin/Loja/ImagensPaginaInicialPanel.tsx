import { useState } from "react";

// Seção "Imagens da página inicial" (Admin > Loja): miniaturas da imagem principal e de "Nossa história".
// O estado é só local (não é salvo com a configuração) e "Escolher" ainda não tem ação. As classes vêm de
// AdminLoja.css.
const DEFAULT_HERO_IMAGE = "/images/hero-cake.webp";
const DEFAULT_STORY_IMAGE = "/images/story-image.webp";

function resolveHomepageImageFallback(
  src: string | null | undefined,
  legacyPath: string,
  fallback: string
): string | null {
  if (src === null) return null;
  if (!src || src === legacyPath) return fallback;
  return src;
}

interface ImagensPaginaInicialPanelProps {
  initialHeroImg?: string | null;
  initialStoryImg?: string | null;
}

export default function ImagensPaginaInicialPanel({
  initialHeroImg,
  initialStoryImg
}: ImagensPaginaInicialPanelProps = {}) {
  const [heroImg, setHeroImg] = useState<string | null>(() =>
    resolveHomepageImageFallback(initialHeroImg, "/images/hero.jpg", DEFAULT_HERO_IMAGE)
  );
  const [storyImg, setStoryImg] = useState<string | null>(() =>
    resolveHomepageImageFallback(initialStoryImg, "/images/story.jpg", DEFAULT_STORY_IMAGE)
  );

  return (
    <section className="loj-panel">
      <h2 className="loj-panel-title">Imagens da página inicial</h2>
      <div className="loj-images-row">
        <div className="loj-image-slot">
          <div className="loj-image-thumb">
            {heroImg ? (
              <img src={heroImg} alt="Imagem principal" />
            ) : (
              <span className="loj-image-empty">Sem imagem</span>
            )}
          </div>
          <span className="loj-image-label">Imagem principal</span>
          <div className="loj-image-actions">
            <button type="button" className="loj-image-link">
              Escolher
            </button>
            <button type="button" className="loj-image-link" onClick={() => setHeroImg(null)}>
              Remover
            </button>
          </div>
        </div>
        <div className="loj-image-slot">
          <div className="loj-image-thumb">
            {storyImg ? (
              <img src={storyImg} alt="Nossa história" />
            ) : (
              <span className="loj-image-empty">Sem imagem</span>
            )}
          </div>
          <span className="loj-image-label">Nossa história</span>
          <div className="loj-image-actions">
            <button type="button" className="loj-image-link">
              Escolher
            </button>
            <button type="button" className="loj-image-link" onClick={() => setStoryImg(null)}>
              Remover
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
