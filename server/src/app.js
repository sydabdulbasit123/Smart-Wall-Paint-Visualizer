const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const authRouter = require("./routes/auth.routes");
const projectRouter = require("./routes/projects.routes");
const userRouter = require("./routes/user.routes");
const catalogRouter = require("./routes/catalog.routes");
const metaRouter = require("./routes/meta.routes");
const adminRouter = require("./routes/admin.routes");
const authMiddleware = require("./middlewares/auth.middleware");
const adminMiddleware = require("./middlewares/admin.middleware");
const { notFound, errorHandler } = require("./middlewares/error.middleware");

const app = express();

// Needed so secure cookies work behind Render/Railway/Heroku proxies
app.set("trust proxy", 1);

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authRouter);
app.use("/api/project", projectRouter);
app.use("/api/user", userRouter);
app.use("/api", catalogRouter);
app.use("/api/meta", metaRouter);
app.use("/api/admin", authMiddleware, adminMiddleware, adminRouter);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
