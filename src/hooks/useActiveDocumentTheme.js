import { useEffect, useState } from "react";
import { getActiveDocumentThemeId, normalizeThemeId } from "../config/themeMediaConfig.js";

/**
 * Tracks live document `data-theme` attribute changes unless an explicit `themeOverride` is passed.
 */
export default function useActiveDocumentTheme(themeOverride = null) {
    const [docTheme, setDocTheme] = useState(getActiveDocumentThemeId);

    useEffect(() => {
        if (themeOverride || typeof document === "undefined" || typeof MutationObserver === "undefined") {
            return undefined;
        }
        const sync = () => setDocTheme(getActiveDocumentThemeId());
        sync();
        const observer = new MutationObserver(sync);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
        if (document.body) {
            observer.observe(document.body, { attributes: true, attributeFilter: ["data-theme"] });
        }
        return () => observer.disconnect();
    }, [themeOverride]);

    return themeOverride ? normalizeThemeId(themeOverride) : docTheme;
}
