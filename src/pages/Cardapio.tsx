import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Footer from "../components/Footer";
import ProductCard from "../components/ProductCard";
import ProductDetailsModal from "../components/ProductDetailsModal";
import ProductCardSkeleton from "../components/ProductCardSkeleton";
import { useSkeletonVisibility } from "../hooks/useSkeletonVisibility";
import CartWidget from "../components/CartWidget";
import { useCatalogProducts } from "../hooks/useCatalogProducts";
import { useStoreConfig } from "../hooks/useStoreConfig";
import { useCart } from "../context/CartContext";
import { useScrollReveal } from "../hooks/useScrollReveal";
import { catalogCategories } from "./catalogCategories";
import StorefrontFrame from "../components/StorefrontFrame";
import ChristmasOverlay from "../components/christmas/ChristmasOverlay";
import "./Cardapio.css";

// `null` = "Todos", opção sintética da interface (nunca uma categoria
// persistida). Qualquer outro valor é o SLUG canônico da categoria
// (`categorias.id`), nunca o nome de exibição.
type CategoryFilter = string | null;

export default function Cardapio() {
  const { products, loading, error } = useCatalogProducts();
  const storeConfig = useStoreConfig();
  // Skeleton só em carregamento lento, e nunca num piscar (ver o hook).
  // Enquanto visível, segura os cards reais para a troca acontecer de uma vez.
  const mostrarSkeleton = useSkeletonVisibility(loading);
  const categories = useMemo(() => catalogCategories(products), [products]);

  const [activeFilter, setActiveFilter] = useState<CategoryFilter>(null);
  const [isFiltering, setIsFiltering] = useState(false);
  const [displayFilter, setDisplayFilter] = useState<CategoryFilter>(null);
  const [containerHeight, setContainerHeight] = useState<number | "auto">("auto");
  const productsAreaRef = useRef<HTMLDivElement>(null);
  // Id (não o objeto): o detalhe sempre lê o produto atual do catálogo, com a
  // disponibilidade mais recente.
  const [detalheId, setDetalheId] = useState<number | null>(null);

  const {
    cartItems,
    cartOpen,
    setCartOpen,
    addToCart,
    updateQuantity,
    removeItem,
    reconcileWithProducts
  } = useCart();

  const cartQuantities = useMemo(() => {
    const map = new Map<number, number>();
    for (const item of cartItems) {
      map.set(item.id, (map.get(item.id) ?? 0) + item.quantity);
    }
    return map;
  }, [cartItems]);

  useEffect(() => {
    if (products.length > 0) {
      reconcileWithProducts(products);
    }
  }, [products, reconcileWithProducts]);

  const produtoDetalhe =
    detalheId === null ? null : (products.find(p => p.id === detalheId) ?? null);
  const fecharDetalhe = useCallback(() => setDetalheId(null), []);

  const headingRef = useScrollReveal<HTMLDivElement>(0.15);

  const handleFilterChange = (cat: CategoryFilter) => {
    if (cat === activeFilter) return;
    setActiveFilter(cat);
    setIsFiltering(true);

    // Trava a altura atual antes de trocar o conteúdo, para poder animar
    // suavemente até a altura do novo filtro — sem isso, o container (e
    // tudo que vem depois dele, como o Footer) pula de golpe pra nova
    // altura no meio da transição de fade.
    if (productsAreaRef.current) {
      setContainerHeight(productsAreaRef.current.scrollHeight);
    }

    // Fade out → troca conteúdo → fade in
    setTimeout(() => {
      setDisplayFilter(cat);
      requestAnimationFrame(() => {
        setIsFiltering(false);
      });
    }, 250);
  };

  // Depois que o conteúdo troca (displayFilter muda), mede a altura real
  // do novo conteúdo e anima até ela. Só faz isso quando já estamos numa
  // transição (containerHeight travado em número pelo handleFilterChange
  // acima) — no carregamento inicial containerHeight continua "auto" e
  // nada é animado aqui.
  // biome-ignore lint/correctness/useExhaustiveDependencies: displayFilter é gatilho: remede a altura só quando o conteúdo troca; containerHeight é apenas lido
  useLayoutEffect(() => {
    if (typeof containerHeight === "number" && productsAreaRef.current) {
      setContainerHeight(productsAreaRef.current.scrollHeight);
    }
  }, [displayFilter]);

  // Se uma revalidação remover a categoria selecionada, volta para a visão
  // completa em vez de manter uma aba órfã e um catálogo aparentemente vazio.
  useEffect(() => {
    if (activeFilter !== null && !categories.some(c => c.slug === activeFilter)) {
      setActiveFilter(null);
      setDisplayFilter(null);
      setIsFiltering(false);
      setContainerHeight("auto");
    }
  }, [activeFilter, categories]);

  const handleContainerTransitionEnd = (event: React.TransitionEvent<HTMLDivElement>) => {
    // Libera para "auto" só depois que a animação de altura (não a de
    // opacidade/transform, que rodam em paralelo) termina, pra manter o
    // layout correto em resizes futuros sem travar numa altura antiga.
    if (event.propertyName === "height") {
      setContainerHeight("auto");
    }
  };

  const filteredProducts =
    displayFilter === null
      ? products
      : products.filter(product => product.categorySlug === displayFilter);

  const groupedProducts = categories
    .map(({ slug, nome }) => ({
      slug,
      nome,
      products: filteredProducts.filter(product => product.categorySlug === slug)
    }))
    .filter(group => group.products.length > 0);

  return (
    <>
      <StorefrontFrame
        className="cardapio-page"
        decor={storeConfig.christmasMode ? <ChristmasOverlay /> : undefined}
      >
        <main className="cardapio-content">
          <div className="section-heading scroll-reveal" ref={headingRef}>
            <div className="heading-text">
              <h1 className="cardapio-title">Cardápio</h1>
              <p className="cardapio-subtitle">
                Escolha e adoce o seu dia com os nossos encantos artesanais.
              </p>
            </div>
            <div className="filter-tabs" role="tablist" aria-label="Filtrar produtos">
              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === null}
                className={`filter-tab ${activeFilter === null ? "active" : ""}`}
                onClick={() => {
                  handleFilterChange(null);
                }}
              >
                Todos
              </button>
              {!mostrarSkeleton &&
                categories.map(({ slug, nome }) => (
                  <button
                    type="button"
                    key={slug}
                    role="tab"
                    aria-selected={activeFilter === slug}
                    className={`filter-tab ${activeFilter === slug ? "active" : ""}`}
                    onClick={() => {
                      handleFilterChange(slug);
                    }}
                  >
                    {nome}
                  </button>
                ))}
              {mostrarSkeleton &&
                [0, 1].map(i => (
                  <span
                    key={i}
                    className="filter-tab-skeleton skeleton-shimmer"
                    aria-hidden="true"
                  />
                ))}
            </div>
          </div>

          {error && !mostrarSkeleton && <p className="cardapio-subtitle">{error}</p>}

          <div
            className="products-area"
            style={{
              height: containerHeight === "auto" ? "auto" : `${containerHeight}px`
            }}
            onTransitionEnd={handleContainerTransitionEnd}
          >
            <div
              ref={productsAreaRef}
              className={`products-area-inner ${isFiltering ? "products-area--out" : "products-area--in"}`}
            >
              {mostrarSkeleton && (
                <section className="category-group" role="status" aria-busy="true">
                  <span className="skeleton-sr-only">Carregando cardápio…</span>
                  <span className="skeleton-category-title skeleton-shimmer" aria-hidden="true" />
                  <div className="products-grid" aria-hidden="true">
                    {[0, 1, 2, 3].map(i => (
                      <div key={i} className="product-card-wrapper">
                        <ProductCardSkeleton />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {!loading && !mostrarSkeleton && !error && filteredProducts.length === 0 && (
                <p className="cardapio-empty-state">Nenhum produto disponível no momento.</p>
              )}

              {!mostrarSkeleton &&
                groupedProducts.map(({ slug, nome, products: categoryProducts }) => (
                  <section
                    key={slug}
                    className="category-group scroll-reveal revealed"
                    aria-label={nome}
                  >
                    <h2 className="category-title">{nome}</h2>
                    <div className="products-grid">
                      {categoryProducts.map((product, index) => (
                        <div
                          key={product.id}
                          className="product-card-wrapper filter-card"
                          style={{ animationDelay: `${index * 0.08}s` }}
                        >
                          <ProductCard
                            product={product}
                            quantityInCart={cartQuantities.get(product.id) ?? 0}
                            onAddToCart={() => addToCart(product)}
                            onOpenDetails={() => setDetalheId(product.id)}
                          />
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
            </div>
          </div>
        </main>
        <Footer />
      </StorefrontFrame>
      {produtoDetalhe && (
        <ProductDetailsModal
          product={produtoDetalhe}
          quantityInCart={cartQuantities.get(produtoDetalhe.id) ?? 0}
          onClose={fecharDetalhe}
          onAddToCart={quantidade => addToCart(produtoDetalhe, quantidade)}
        />
      )}
      <CartWidget
        items={cartItems}
        isOpen={cartOpen}
        onOpen={() => setCartOpen(true)}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={updateQuantity}
        onRemoveItem={removeItem}
      />
    </>
  );
}
