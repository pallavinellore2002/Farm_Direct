import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

export default function ScrollToTop() {
    const { pathname, key } = useLocation();
    const navigationType = useNavigationType();
    const isFirstRender = useRef(true);

    useEffect(() => {
        // Skip the initial mount so the browser's natural restore still applies on first load.
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        // On POP (browser back/forward) let the browser restore scroll position.
        if (navigationType === "POP") return;
        // Any new navigation (PUSH/REPLACE), including Home links that resolve to the
        // current route (same pathname), scrolls to the top.
        window.scrollTo(0, 0);
    }, [pathname, key, navigationType]);

    return null;
}
