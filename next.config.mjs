
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isVercel = Boolean(process.env.VERCEL);

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Match GestionCabinetPediatrique on Vercel (avoid standalone output splitting/overhead),
  // while preserving standalone output for local/Electron builds.
  ...(isVercel ? {} : { output: "standalone" }),
  outputFileTracingRoot: __dirname,
  outputFileTracingExcludes: {
    "**/*": [
      "./node_modules/electron/**/*",
      "./dist/**/*",
      "./backups/**/*",
      "./.next/cache/**/*",
      ...(isVercel
        ? [
            "./app/generated/prisma/query_engine-windows.dll.node*",
            "./app/generated/prisma/libquery_engine-debian-*",
            "./app/generated/prisma/libquery_engine-linux-musl-*",
          ]
        : []),
    ],
  },

  async rewrites() {
    return [
      { source: "/medicament", destination: "/Medicament" },
      { source: "/medicaments", destination: "/Medicament" },
      { source: "/vaccin", destination: "/Vaccinations" },
      { source: "/vaccins", destination: "/Vaccinations" },
      { source: "/vaccination", destination: "/Vaccinations" },
      { source: "/vaccinations", destination: "/Vaccinations" },
      { source: "/bilan", destination: "/Bilans" },
      { source: "/bilans", destination: "/Bilans" },
      { source: "/patient", destination: "/Patients" },
      { source: "/patients", destination: "/Patients" },
      { source: "/consulter", destination: "/Consulter" },
      { source: "/accueil", destination: "/Accueill" },
      { source: "/accueill", destination: "/Accueill" },
      { source: "/apropos", destination: "/Apropos" },
      { source: "/params", destination: "/Params" },
      { source: "/parametre", destination: "/Params" },
      { source: "/parametres", destination: "/Params" },
      { source: "/predifined", destination: "/Predifined" },
    ];
  },
};

export default nextConfig;
