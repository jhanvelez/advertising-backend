import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Genera un servidor autocontenido en .next/standalone para la imagen Docker.
  output: "standalone",
  // El pool de PostgreSQL y bcrypt deben cargarse en Node, no empaquetarse.
  serverExternalPackages: ["pg", "bcryptjs"],
};

export default nextConfig;
