import express from "express";
const app = express();
app.use(express.json());

// request logger
app.use((req, res, next)=>{
    const start = Date.now();

    res.on("finish", ()=>{
        const duration = Date.now() - start;
        console.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
    });
    next();
});

app.get("/health", (req, res) =>{
    res.status(200).json({ status: "ok", 
        uptime: process.uptime(), 
        timestamp: new Date().toISOString() });
});

app.use((req, res) => {
    res.status(404).json({
        error: "Not Found",
        path: req.originalUrl,
    });
});

app.use((err, req, res, next) => {
    console.error(err);
    const status = err.status || 500;
    res.status(status).json({
        error: status === 500 ? "Internal Server Error" : err.message,
    });
});

export default app

