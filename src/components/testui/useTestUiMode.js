import { createContext, useContext } from "react";

export const TestUiModeContext = createContext(false);

export function useTestUiMode() {
    return useContext(TestUiModeContext);
}
