import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./lib/auth";
import { primeFeedback } from "./lib/feedback";
import { SPRING } from "./lib/motion";
import { applyTheme, watchSystemTheme } from "./lib/theme";
import "./styles/tokens.css";
import "./styles/bundle.css";
import "./styles/screens.css";
import "./styles/app.css";
import "./styles/motion.css";
import { ToastProvider } from "./ui/Toast";

applyTheme();
// CSS transitions share the JS spring (a sampled linear() curve) through this variable.
document.documentElement.style.setProperty("--spring", SPRING);
watchSystemTheme();
primeFeedback();

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true } },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      {/* Route changes commit synchronously, so view transitions can snapshot the new screen. */}
      <BrowserRouter useTransitions={false}>
        <AuthProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
