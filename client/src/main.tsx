import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { installUE5Bridge } from "./ue5/ue5Bridge";
import "./index.css";

installUE5Bridge();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
