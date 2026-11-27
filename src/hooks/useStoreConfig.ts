import { useEffect, useState } from "react";
import { DEFAULT_STORE_CONFIG, fetchStoreConfig } from "../api/storeConfig";
import { useOptionalStoreConfigContext } from "../context/StoreConfigContext";

// Configuração pública da loja (horário, endereço, WhatsApp, Modo Natal...): usa o provider
// compartilhado quando montado dentro da aplicação, ou busca diretamente quando montado isolado.
export function useStoreConfig() {
  const shared = useOptionalStoreConfigContext();
  const [localConfig, setLocalConfig] = useState(DEFAULT_STORE_CONFIG);

  useEffect(() => {
    if (shared) return;
    let active = true;
    void fetchStoreConfig()
      .then(config => {
        if (active) setLocalConfig(config);
      })
      .catch(() => {
        // A home continua utilizável com os valores padrão se a configuração
        // pública estiver temporariamente indisponível.
      });

    return () => {
      active = false;
    };
  }, [shared]);

  return shared ? shared.storeConfig : localConfig;
}
