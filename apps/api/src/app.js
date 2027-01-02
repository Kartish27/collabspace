import express from "express";
import authRouter from "./routes/auth.js";
import workspacesRouter from "./routes/workspaces.js";
import { requireAuth } from "./middleware/requireAuth.js";
import documentsRouter from "./routes/documents.js";
const app = express();

// request logger
app.use((req, res, next)=>{
    const start = Date.now();

    res.on("finish", ()=>{
        const duration = Date.now() - start;
        console.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
    });
    next();
});

app.use(express.json());

app.get("/health", (req, res) =>{
    res.status(200).json({ status: "ok", 
        uptime: process.uptime(), 
        timestamp: new Date().toISOString() });
});

app.use("/auth", authRouter);
app.use("/workspaces", requireAuth, workspacesRouter);
app.use("/workspaces/:workspaceId/documents", requireAuth, documentsRouter);

app.use((req, res) => {
    res.status(404).json({
        error: "Not Found",
        path: req.originalUrl,
    });
});

app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({
        error: err.expose ? err.message : "Internal Server Error",
    });
});

export default app

