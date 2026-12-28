import type { MetadataRoute } from "next";
import { getPosts } from "@/lib/posts";
import { getCatalog } from "@/lib/agent-skills/catalog";

export const revalidate = 1800;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const { skills } = await getCatalog();
	const base = "https://sujanshrestha.ca";
	// No fabricated modification dates: article dates remain their published dates.
	return [
		{ url: base, changeFrequency: "monthly", priority: 1 },
		{ url: `${base}/blogs`, changeFrequency: "weekly", priority: 0.8 },
		{ url: `${base}/agents-skill`, changeFrequency: "monthly", priority: 0.7 },
		...skills.map(({ slug }) => ({
			url: `${base}/agents-skill/${slug}`,
			changeFrequency: "monthly" as const,
			priority: 0.4,
		})),
		...getPosts().map((post) => ({
			url: `${base}/blogs/${post.slug}`,
			changeFrequency: "monthly" as const,
			priority: 0.6,
		})),
	];
}
