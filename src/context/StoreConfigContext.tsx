import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { DEFAULT_STORE_CONFIG, fetchStoreConfig, type StoreConfig } from "../api/storeConfig";

interface StoreConfigContextValue {
  storeConfig: StoreConfig;
  setStoreConfig: (config: StoreConfig) => void;
}

const StoreConfigContext = createContext<StoreConfigContextValue | null>(null);

export const STORE_CONFIG_UPDATED_EVENT = "rp:store-config-updated";

export function notifyStoreConfigUpdated(config: StoreConfig): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<StoreConfig>(STORE_CONFIG_UPDATED_EVENT, { detail: config }));
}

/**
 * Compartilha a configuração pública da loja entre rotas (incluindo o switch de Modo Natal),
 * evitando múltiplas chamadas a `/api/config` durante a navegação na SPA.
 */
export function StoreConfigProvider({ children }: { children: ReactNode }) {
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(DEFAULT_STORE_CONFIG);

  useEffect(() => {
    let active = true;
    void fetchStoreConfig()
      .then(config => {
        if (active) setStoreConfig(config);
      })
      .catch(() => {
        // Mantém os valores padrão caso a configuração pública esteja indisponível.
      });

    const handleUpdated = (event: Event) => {
      const detail = (event as CustomEvent<StoreConfig>).detail;
      if (detail) setStoreConfig(detail);
    };

    window.addEventListener(STORE_CONFIG_UPDATED_EVENT, handleUpdated);
    return () => {
      active = false;
      window.removeEventListener(STORE_CONFIG_UPDATED_EVENT, handleUpdated);
    };
  }, []);

  return (
    <StoreConfigContext.Provider value={{ storeConfig, setStoreConfig }}>
      {children}
    </StoreConfigContext.Provider>
  );
}

export function useOptionalStoreConfigContext(): StoreConfigContextValue | null {
  return useContext(StoreConfigContext);
}
