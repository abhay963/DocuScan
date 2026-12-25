import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { Toaster } from "react-hot-toast";

import "./index.css";
import App from "./App.jsx";
import { AuthProvider } from "./lib/auth.jsx";
import { ThemeProvider, useTheme } from "./lib/theme.jsx";
import { UploadProvider } from "./lib/uploads.jsx";

function ThemedToasts() {
  const { isDark } = useTheme();
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3800,
          style: {
            background: isDark ? "#120e0e" : "#ffffff",
            color: isDark ? "#f5f5f5" : "#111827",
            border: isDark ? "1px solid rgba(255, 255, 255, 0.12)" : "1px solid #e5e7eb",
            boxShadow: isDark
              ? "0 18px 40px -12px rgba(0, 0, 0, 0.85), 0 0 24px -10px rgba(255, 69, 0, 0.25)"
              : "0 14px 36px -12px rgba(15, 23, 42, 0.14)",
            borderRadius: "12px",
            fontSize: "13.5px",
            padding: "11px 14px",
            backdropFilter: "blur(16px)",
          },
          success: {
            iconTheme: { primary: "#10b981", secondary: isDark ? "#090707" : "#ffffff" },
          },
          error: {
            iconTheme: { primary: "#ff4500", secondary: "#fff4eb" },
          },
        }}
      />
      <ToastContainer
        position="top-right"
        autoClose={4000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        theme={isDark ? "dark" : "light"}
      />
    </>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <UploadProvider>
          <App />
        </UploadProvider>
        <ThemedToasts />
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>
);
