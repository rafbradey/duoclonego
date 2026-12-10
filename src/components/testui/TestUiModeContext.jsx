import { TestUiModeContext } from "./useTestUiMode.js";

export function TestUiModeProvider({ children }) {
    return (
        <TestUiModeContext.Provider value={true}>
            {children}
        </TestUiModeContext.Provider>
    );
}

export default TestUiModeProvider;
