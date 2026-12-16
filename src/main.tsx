import React from "react";
import { createRoot } from "react-dom/client";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import * as Sentry from "@sentry/react";
import { LiveApp, DemoApp } from "./App";
import "./styles.css";

// Sentry is a Build Break partner and does real work here: error capture,
// tracing, session replay on error, and user feedback from the Report button.
Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN || undefined,
  integrations: [Sentry.browserTracingIntegration(), Sentry.replayIntegration()],
  tracesSampleRate: 1.0,
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 1.0,
  environment: import.meta.env.MODE,
});

const convexUrl = import.meta.env.VITE_CONVEX_URL as string | undefined;
const app = convexUrl ? (
  <ConvexProvider client={new ConvexReactClient(convexUrl)}><LiveApp /></ConvexProvider>
) : (<DemoApp />);

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Sentry.ErrorBoundary fallback={<div className="fatal"><h1>Something broke.</h1><p>Sentry caught it. Refresh and your circle is still safe in Convex.</p></div>}>
      {app}
    </Sentry.ErrorBoundary>
  </React.StrictMode>
);
