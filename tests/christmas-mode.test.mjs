import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { JSDOM } from "jsdom";

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  url: "https://local.test"
});
const channels = [];
const NativeMessageChannel = globalThis.MessageChannel;
globalThis.MessageChannel = class extends NativeMessageChannel {
  constructor() {
    super();
    channels.push(this);
  }
};

for (const name of [
  "window",
  "document",
  "navigator",
  "Element",
  "HTMLElement",
  "HTMLCanvasElement",
  "SVGElement",
  "Node",
  "Event",
  "CustomEvent",
  "MouseEvent",
  "KeyboardEvent",
  "MutationObserver",
  "getComputedStyle",
  "localStorage"
]) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.IntersectionObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Canvas 2D mock leve para JSDOM
const noop = () => {};
dom.window.HTMLCanvasElement.prototype.getContext = () => ({
  setTransform: noop,
  clearRect: noop,
  beginPath: noop,
  arc: noop,
  fill: noop,
  save: noop,
  restore: noop,
  translate: noop,
  rotate: noop,
  moveTo: noop,
  lineTo: noop,
  stroke: noop,
  fillStyle: "",
  strokeStyle: "",
  lineWidth: 1,
  lineCap: "round"
});

let rafSeq = 0;
let rafCalls = 0;
const rafTimers = new Map();
const raf = callback => {
  rafCalls += 1;
  const id = ++rafSeq;
  const timer = setTimeout(() => {
    rafTimers.delete(id);
    callback(performance.now());
  }, 16);
  rafTimers.set(id, timer);
  return id;
};
const cancelRaf = id => {
  const timer = rafTimers.get(id);
  if (timer) {
    clearTimeout(timer);
    rafTimers.delete(id);
  }
};
globalThis.requestAnimationFrame = raf;
globalThis.cancelAnimationFrame = cancelRaf;
dom.window.requestAnimationFrame = raf;
dom.window.cancelAnimationFrame = cancelRaf;

let reduceMotion = false;
dom.window.matchMedia = query => ({
  matches: query === "(prefers-reduced-motion: reduce)" ? reduceMotion : false,
  media: query,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false
});
globalThis.matchMedia = dom.window.matchMedia;
dom.window.scrollTo = () => {};

let visibilityState = "visible";
Object.defineProperty(dom.window.document, "visibilityState", {
  configurable: true,
  get: () => visibilityState
});

test.after(() => {
  for (const timer of rafTimers.values()) clearTimeout(timer);
  rafTimers.clear();
  dom.window.close();
  for (const channel of channels) {
    channel.port1.close();
    channel.port2.close();
  }
  globalThis.MessageChannel = NativeMessageChannel;
});

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    loader: "tsx",
    contents: `
      import React from 'react';
      import {createRoot} from 'react-dom/client';
      import {MemoryRouter} from 'react-router-dom';
      import {CartProvider} from './src/context/CartContext';
      import {StoreThemeProvider} from './src/context/StoreThemeContext';
      import {StoreConfigProvider} from './src/context/StoreConfigContext';
      import {NotificacoesProvider} from './src/admin/notificacoes/NotificacoesContext';
      import Homepage from './src/pages/Homepage';
      import Cardapio from './src/pages/Cardapio';
      import Header from './src/components/Header';
      import AdminLoja from './src/admin/Loja/AdminLoja';
      import ChristmasOverlay from './src/components/christmas/ChristmasOverlay';
      import ChristmasHeaderDecor from './src/components/christmas/ChristmasHeaderDecor';
      export {act} from 'react';

      function StorefrontShell({initialEntry, children}) {
        return (
          <MemoryRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}} initialEntries={[initialEntry]}>
            <StoreThemeProvider>
              <StoreConfigProvider>
                <CartProvider>{children}</CartProvider>
              </StoreConfigProvider>
            </StoreThemeProvider>
          </MemoryRouter>
        );
      }

      export function mountHome(container) {
        const root = createRoot(container);
        root.render(<StorefrontShell initialEntry="/"><Homepage /></StorefrontShell>);
        return root;
      }

      export function mountCardapio(container) {
        const root = createRoot(container);
        root.render(<StorefrontShell initialEntry="/cardapio"><Cardapio /></StorefrontShell>);
        return root;
      }

      export function mountHeaderAt(container, path, variant) {
        const root = createRoot(container);
        root.render(
          <StorefrontShell initialEntry={path}>
            <Header variant={variant} />
          </StorefrontShell>
        );
        return root;
      }

      export function mountChristmasDirect(container) {
        const root = createRoot(container);
        root.render(
          <>
            <ChristmasOverlay />
            <ChristmasHeaderDecor />
          </>
        );
        return root;
      }

      export function mountAdminLoja(container) {
        const root = createRoot(container);
        root.render(
          <NotificacoesProvider>
            <AdminLoja />
          </NotificacoesProvider>
        );
        return root;
      }
    `
  },
  bundle: true,
  write: false,
  format: "esm",
  platform: "browser",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"development"' },
  loader: { ".css": "empty", ".png": "dataurl", ".webp": "dataurl", ".svg": "dataurl" }
});

const ui = await import(
  `data:text/javascript;base64,${Buffer.from(`${bundle.outputFiles[0].text}\n//# sourceURL=christmas-mode-bundle.mjs`).toString("base64")}`
);

const container = document.getElementById("root");
const flush = () =>
  ui.act(async () => {
    await new Promise(setImmediate);
    await new Promise(setImmediate);
  });

const baseConfig = {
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
  address: "Rua Lais Bertoni Pereira 182",
  mapsLink: "https://maps.google.com/?q=Temponi+Concept",
  deliveryStatus: "unavailable",
  whatsapp: "(33) 99128-5907",
  defaultMessage: "Olá!",
  christmasMode: false
};

async function unmount(root) {
  await ui.act(async () => root.unmount());
  container.innerHTML = "";
}

function mockApis(t, configOverride = {}) {
  const config = { ...baseConfig, ...configOverride };
  const putBodies = [];
  t.mock.method(globalThis, "fetch", async (url, options = {}) => {
    const href = String(url);
    if (href === "/api/config") {
      if (options.method === "PUT") {
        const parsed = JSON.parse(String(options.body));
        putBodies.push(parsed);
        return Response.json({ config: parsed });
      }
      return Response.json({ config });
    }
    if (href === "/api/produtos") return Response.json({ produtos: [] });
    if (href.endsWith("/api/admin/notificacoes")) {
      return Response.json({ notificacoes: [], naoLidas: 0 });
    }
    return Response.json({ ok: true });
  });
  return { putBodies };
}

test("Modo Natal desativado por padrão não renderiza efeitos na Home nem no Cardápio", async t => {
  mockApis(t, { christmasMode: false });

  let root = await ui.act(async () => ui.mountHome(container));
  await flush();
  try {
    assert.equal(container.querySelector(".christmas-overlay"), null);
    assert.equal(container.querySelector(".christmas-logo-hat"), null);
    assert.equal(container.querySelector(".christmas-header-decor"), null);
  } finally {
    await unmount(root);
  }

  root = await ui.act(async () => ui.mountCardapio(container));
  await flush();
  try {
    assert.equal(container.querySelector(".christmas-overlay"), null);
    assert.equal(container.querySelector(".christmas-logo-hat"), null);
    assert.equal(container.querySelector(".christmas-header-decor"), null);
  } finally {
    await unmount(root);
  }
});

test("Modo Natal ativado renderiza efeitos acessíveis e não-interativos apenas na Home e no Cardápio", async t => {
  mockApis(t, { christmasMode: true });
  visibilityState = "visible";
  reduceMotion = false;

  for (const mountFn of [ui.mountHome, ui.mountCardapio]) {
    const root = await ui.act(async () => mountFn(container));
    await flush();
    try {
      const overlay = container.querySelector(".christmas-overlay");
      const hat = container.querySelector(".christmas-logo-hat");
      const headerDecor = container.querySelector(".christmas-header-decor");
      assert.ok(overlay, "overlay de neve e estrelas presente");
      assert.ok(hat, "gorro no logotipo presente");
      assert.ok(headerDecor, "luzes e neve no cabeçalho presentes");
      assert.equal(overlay.getAttribute("aria-hidden"), "true");
      assert.equal(hat.getAttribute("aria-hidden"), "true");
      assert.equal(headerDecor.getAttribute("aria-hidden"), "true");
      assert.equal(
        overlay.querySelectorAll("button, a, input, [tabindex]").length,
        0,
        "overlay não deve conter elementos focáveis"
      );
      assert.ok(overlay.querySelectorAll(".christmas-star").length >= 6);
    } finally {
      await unmount(root);
    }
  }

  // Rotas de checkout, acompanhamento e admin NÃO recebem efeitos natalinos no Header
  for (const [path, variant] of [
    ["/checkout", "storefront"],
    ["/pedido/abc123", "storefront"],
    ["/admin", "admin"]
  ]) {
    const root = await ui.act(async () => ui.mountHeaderAt(container, path, variant));
    await flush();
    try {
      assert.equal(container.querySelector(".christmas-logo-hat"), null, `${path} sem gorro`);
      assert.equal(container.querySelector(".christmas-header-decor"), null, `${path} sem luzes`);
    } finally {
      await unmount(root);
    }
  }
});

test("Respeita prefers-reduced-motion e pausa quando a página fica oculta", async t => {
  mockApis(t, { christmasMode: true });
  visibilityState = "visible";
  reduceMotion = true;
  rafCalls = 0;

  let root = await ui.act(async () => ui.mountChristmasDirect(container));
  await flush();
  await ui.act(async () => {
    await new Promise(resolve => setTimeout(resolve, 50));
  });
  try {
    assert.equal(rafCalls, 0, "não inicia loop rAF em prefers-reduced-motion");
    assert.equal(
      container.querySelector(".christmas-overlay")?.getAttribute("data-christmas-paused"),
      "true"
    );
  } finally {
    await unmount(root);
  }

  reduceMotion = false;
  visibilityState = "visible";
  rafCalls = 0;
  root = await ui.act(async () => ui.mountChristmasDirect(container));
  await flush();
  await ui.act(async () => {
    await new Promise(resolve => setTimeout(resolve, 50));
  });
  try {
    assert.ok(rafCalls > 0, "animação de neve agenda frames quando visível e sem redução");
    assert.equal(
      container.querySelector(".christmas-overlay")?.getAttribute("data-christmas-paused"),
      null
    );

    visibilityState = "hidden";
    await ui.act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    const callsWhenHidden = rafCalls;
    await ui.act(async () => {
      await new Promise(resolve => setTimeout(resolve, 60));
    });
    assert.equal(
      container.querySelector(".christmas-overlay")?.getAttribute("data-christmas-paused"),
      "true"
    );
    assert.equal(
      container.querySelector(".christmas-header-decor")?.getAttribute("data-christmas-paused"),
      "true"
    );
    assert.equal(rafTimers.size, 0, "cancela rAF pendente ao ocultar a página");
    assert.equal(rafCalls, callsWhenHidden, "não agenda novos frames enquanto a página está oculta");
  } finally {
    visibilityState = "visible";
    await unmount(root);
  }
});

test("AdminLoja exibe switch Modo Natal e persiste via PUT /api/config", async t => {
  const { putBodies } = mockApis(t, { christmasMode: false });
  const root = await ui.act(async () => ui.mountAdminLoja(container));
  await flush();
  try {
    const sw = container.querySelector('[role="switch"]');
    assert.ok(sw, "switch Modo Natal renderizado");
    assert.equal(sw.getAttribute("aria-checked"), "false");

    await ui.act(async () => {
      sw.click();
    });
    assert.equal(sw.getAttribute("aria-checked"), "true");

    const saveBtn = container.querySelector(".loj-btn-save");
    await ui.act(async () => {
      saveBtn.click();
    });
    await flush();

    assert.equal(putBodies.length, 1);
    assert.equal(putBodies[0].christmasMode, true);
  } finally {
    await unmount(root);
  }
});
