import bodyParser from "body-parser";
import express from "express";
import cors from "cors";
import epiRoutes from "./routes/epiRoutes.js";
import departementRoutes from "./routes/departementRoutes.js";
import employeRoutes from "./routes/employeRoutes.js";
import distributionRoutes from "./routes/distributionRoutes.js";
import personnelHseRoutes from "./routes/personnelHseRoutes.js";
import formationRoutes from "./routes/formationRoutes.js";
import auditRoutes from "./routes/auditRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import { swaggerUi, swaggerDocs } from "./swaggerConfig.js";
import authenticate from "./middleware/authenticate.js";

import seanceRoutes from "./routes/seanceRoutes.js";

import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Fichiers statiques
app.use(express.static(path.join(__dirname, "public")));

// CORS — dev + production (FRONT_URL défini dans .env)
const allowedOrigins = ["http://localhost:3000"];
if (process.env.FRONT_URL) allowedOrigins.push(process.env.FRONT_URL);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);


// JSON body parser
app.use(bodyParser.json());

// Route racine
app.get("/", (req, res) => res.send("API en fonctionnement"));

// 1️⃣ Routes PUBLIQUES (login / register)
app.use("/api", authRoutes);

// 2️⃣ Middleware d’authentification global pour tout le reste

app.use("/api", departementRoutes);
app.use("/api", employeRoutes);
app.use("/api", distributionRoutes);
app.use("/api", personnelHseRoutes);
app.use("/api", formationRoutes);
app.use("/api", auditRoutes);
app.use("/api", seanceRoutes);



// app.use("/api", authenticate);
// 3️⃣ Routes PROTÉGÉES
app.use("/api", epiRoutes);


// Docs Swagger (publices ou protégées selon votre choix)
// Si vous voulez les rendre publiques, placez-les avant `authenticate`.
// Ici, on les laisse publiques :
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// Démarrage du serveur
app.listen(PORT, () => {
  console.log(`Serveur actif sur http://localhost:${PORT}`);
  console.log(
    `Documentation Swagger disponible sur http://localhost:${PORT}/api-docs`
  );
});
