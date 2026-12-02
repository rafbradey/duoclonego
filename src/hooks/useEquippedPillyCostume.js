import { useEffect, useState } from "react";
import { getCurrentUser } from "../services/userService.js";

// SSR always uses classic expression poses; hydrate from the canonical profile after mounting.
export default function useEquippedPillyCostume() {
    const [costume, setCostume] = useState(null);
    useEffect(() => {
        let mounted = true;
        let receivedUpdate = false;
        const update = (event) => { receivedUpdate = true; setCostume(event.detail?.user?.equipped_pilly_costume || null); };
        window.addEventListener("duoclongo:user-updated", update);
        getCurrentUser().then((user) => { if (mounted && !receivedUpdate) setCostume(user?.equipped_pilly_costume || null); }).catch(() => {});
        return () => { mounted = false; window.removeEventListener("duoclongo:user-updated", update); };
    }, []);
    return costume;
}
