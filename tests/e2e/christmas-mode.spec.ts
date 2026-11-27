import { expect, test, type Page } from "@playwright/test";

const SAMPLE_PRODUCTS = [
  {
    id: 1,
    nome: "Bolo de Ninho com Nutella",
    descricao: "Massa fofinha de baunilha com creme de Ninho e creme de avelã.",
    preco_centavos: 1800,
    disponivel: 1,
    estoque: 8,
    estoque_reservado: 0,
    ordem: 1,
    categoria: "bolos-no-pote",
    categoria_nome: "Bolos no Pote",
    destaque: 1,
    novo: 1,
    promocao_ativa: 0,
    preco_promocional_centavos: null,
    promocao_inicio: null,
    promocao_fim: null,
    image_key: null
  },
  {
    id: 2,
    nome: "Mini Pudim Tradicional",
    descricao: "Pudim cremoso de leite condensado com calda dourada de caramelo.",
    preco_centavos: 1400,
    disponivel: 1,
    estoque: 10,
    estoque_reservado: 0,
    ordem: 2,
    categoria: "pudins",
    categoria_nome: "Pudins",
    destaque: 0,
    novo: 0,
    promocao_ativa: 1,
    preco_promocional_centavos: 1190,
    promocao_inicio: null,
    promocao_fim: null,
    image_key: null
  }
];

function baseStoreConfig(christmasMode: boolean) {
  return {
    days: [
      { label: "Seg", active: false },
      { label: "Ter", active: true },
      { label: "Qua", active: true },
      { label: "Qui", active: true },
      { label: "Sex", active: true },
      { label: "Sáb", active: true },
      { label: "Dom", active: false }
    ],
    openTime: "09:00",
    closeTime: "20:00",
    localName: "Temponi Concept",
    address: "Rua Lais Bertoni Pereira 182 Cambuí Sala 07",
    mapsLink: "https://maps.google.com/?q=Temponi+Concept",
    deliveryStatus: "unavailable",
    whatsapp: "(33) 99128-5907",
    defaultMessage: "Olá! Gostaria de fazer um pedido de bolo.",
    christmasMode
  };
}

async function mockStorefront(page: Page, christmasMode: boolean) {
  await page.route(
    url => url.pathname.startsWith("/api/"),
    route => {
      const path = new URL(route.request().url()).pathname;
      if (path === "/api/config") {
        return route.fulfill({ json: { config: baseStoreConfig(christmasMode) } });
      }
      if (path === "/api/produtos") {
        return route.fulfill({ json: { produtos: SAMPLE_PRODUCTS } });
      }
      return route.fulfill({ json: {} });
    }
  );
}

test("Modo Natal desativado por padrão não renderiza efeitos", async ({ page }) => {
  await mockStorefront(page, false);
  await page.goto("/");
  await page.locator(".hero").waitFor();
  await expect(page.locator(".christmas-overlay")).toHaveCount(0);
  await expect(page.locator(".christmas-logo-hat")).toHaveCount(0);
  await expect(page.locator(".christmas-header-decor")).toHaveCount(0);
});

test("Modo Natal aplica apenas na Home e no Cardápio, sem bloquear interação", async ({ page }) => {
  await mockStorefront(page, true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator(".christmas-overlay").waitFor();

  await expect(page.locator(".christmas-logo-hat")).toBeVisible();
  await expect(page.locator(".christmas-header-decor")).toBeVisible();
  await expect(page.locator(".christmas-snow-canvas")).toBeVisible();

  const overlayCheck = await page.evaluate(() => {
    const overlay = document.querySelector(".christmas-overlay");
    const decor = document.querySelector(".christmas-header-decor");
    const hat = document.querySelector(".christmas-logo-hat");
    const header = document.querySelector(".header");
    return {
      overlayPointer: overlay ? getComputedStyle(overlay).pointerEvents : null,
      decorPointer: decor ? getComputedStyle(decor).pointerEvents : null,
      hatPointer: hat ? getComputedStyle(hat).pointerEvents : null,
      overlayZ: overlay ? getComputedStyle(overlay).zIndex : null,
      headerZ: header ? getComputedStyle(header).zIndex : null,
      overflowX: document.documentElement.scrollWidth - window.innerWidth
    };
  });

  expect(overlayCheck.overlayPointer).toBe("none");
  expect(overlayCheck.decorPointer).toBe("none");
  expect(overlayCheck.hatPointer).toBe("none");
  expect(Number(overlayCheck.overlayZ)).toBeLessThan(Number(overlayCheck.headerZ));
  expect(overlayCheck.overflowX).toBeLessThanOrEqual(0);

  // Clicar no botão CTA da Home continua funcionando normalmente
  await page.getByRole("button", { name: /Saiba mais/i }).click();
  await expect
    .poll(() => page.locator(".homepage-content").evaluate(el => el.scrollTop))
    .toBeGreaterThan(0);

  // Navega para /cardapio: efeitos continuam presentes e filtros funcionam
  await page.goto("/cardapio");
  await page.locator(".christmas-overlay").waitFor();
  await page.getByRole("tab", { name: "Pudins" }).click();
  await expect(page.getByText("Mini Pudim Tradicional")).toBeVisible();

  // Navega para /checkout: efeitos NÃO são renderizados
  await page.goto("/checkout");
  await page.locator(".header").waitFor();
  await expect(page.locator(".christmas-overlay")).toHaveCount(0);
  await expect(page.locator(".christmas-logo-hat")).toHaveCount(0);
  await expect(page.locator(".christmas-header-decor")).toHaveCount(0);
});

test("Densidade reduzida no mobile e respeito a prefers-reduced-motion", async ({ page }) => {
  await mockStorefront(page, true);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator(".christmas-overlay").waitFor();
  const desktopCounts = await page.evaluate(() => ({
    stars: [...document.querySelectorAll(".christmas-star")].filter(
      el => getComputedStyle(el).display !== "none"
    ).length,
    segments: [...document.querySelectorAll(".christmas-light-seg")].filter(
      el => getComputedStyle(el).display !== "none"
    ).length
  }));

  await page.setViewportSize({ width: 390, height: 844 });
  const mobileCounts = await page.evaluate(() => ({
    stars: [...document.querySelectorAll(".christmas-star")].filter(
      el => getComputedStyle(el).display !== "none"
    ).length,
    segments: [...document.querySelectorAll(".christmas-light-seg")].filter(
      el => getComputedStyle(el).display !== "none"
    ).length,
    overflowX: document.documentElement.scrollWidth - window.innerWidth
  }));

  expect(mobileCounts.stars).toBeLessThan(desktopCounts.stars);
  expect(mobileCounts.segments).toBeLessThan(desktopCounts.segments);
  expect(mobileCounts.overflowX).toBeLessThanOrEqual(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  const animNames = await page.evaluate(() => {
    const star = document.querySelector(".christmas-star");
    const bulb = document.querySelector(".christmas-bulb");
    return {
      starAnim: star ? getComputedStyle(star).animationName : null,
      bulbAnim: bulb ? getComputedStyle(bulb).animationName : null
    };
  });
  expect(animNames.starAnim).toBe("none");
  expect(animNames.bulbAnim).toBe("none");
});
