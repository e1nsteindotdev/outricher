import { defineApp } from "convex/server";
import agentConfig from "@convex-dev/agent/convex.config";

const app = defineApp();
app.use(agentConfig);
export default app;
