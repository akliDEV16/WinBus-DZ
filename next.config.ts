import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Traductions FR / EN / AR : voir src/i18n/request.ts et le dossier messages/
const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // La base de données (libSQL / Turso) et l'envoi d'e-mails tournent uniquement côté serveur
  serverExternalPackages: ["@libsql/client", "libsql", "nodemailer", "web-push"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
