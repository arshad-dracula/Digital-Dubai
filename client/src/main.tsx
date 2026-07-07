import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { initDebugModeClass } from "./hooks/useDebugMode";
import "./index.css";

initDebugModeClass();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
