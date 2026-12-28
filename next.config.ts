import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	async headers() {
		return [
			{
				source: "/(.*)",
				headers: [
					{ key: "X-Content-Type-Options", value: "nosniff" },
					{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
					{ key: "X-Frame-Options", value: "DENY" },
					{
						key: "Permissions-Policy",
						value: "camera=(), microphone=(), geolocation=()",
					},
				],
			},
		];
	},
	images: {
		formats: ["image/webp"],
		qualities: [50, 75],
	},
	async redirects() {
		return [
			{
				source: "/blog",
				destination: "/blogs",
				permanent: true,
			},
			// Links copied from the old Skills Lab now go to the file on GitHub.
			{
				source: "/lab/skills/:slug([a-z0-9-]+)/skills.md",
				destination: "https://raw.githubusercontent.com/darkweb19/skills/main/:slug/SKILL.md",
				permanent: true,
			},
			{
				source: "/lab",
				destination: "/agents-skill",
				permanent: true,
			},
			{
				source: "/lab/:path*",
				destination: "/agents-skill",
				permanent: true,
			},
			// The likely misspelling.
			{
				source: "/agent-skills",
				destination: "/agents-skill",
				permanent: true,
			},
		];
	},
};

export default nextConfig;
