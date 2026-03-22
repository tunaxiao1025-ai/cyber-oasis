import React from "react";
import ReactDOM from "react-dom/client";
import { ToastContainer } from "react-toastify";
import { App } from "./App";
import { Providers } from "./Providers";
import { MUDRegistrar } from "./mud/MUDRegistrar";
import "react-toastify/dist/ReactToastify.css";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Providers>
      <MUDRegistrar />
      <App />
      <ToastContainer position="bottom-left" theme="dark" />
    </Providers>
  </React.StrictMode>
);
