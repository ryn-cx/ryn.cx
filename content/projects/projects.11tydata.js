// TODO: Validate
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { codeToHtml } from "shiki";

const SHIKI_THEME = "one-dark-pro";

// An agents.md page shares its directory with a sibling index.md. Read that
// index.md's front matter so agents pages can fall back to it for any field they
// don't define themselves (e.g. inherit the image/urls, override only title).
function siblingIndexData(data) {
	if (data.page.fileSlug !== "agents") return {};
	const indexPath = path.join(path.dirname(data.page.inputPath), "index.md");
	if (!fs.existsSync(indexPath)) return {};
	return matter(fs.readFileSync(indexPath, "utf8")).data;
}

export default {
	tags: [
		"projects"
	],
	"layout": "layouts/project.njk",
	eleventyComputed: {
		// Only index.md pages belong in the projects listing. Anything else (e.g. a
		// sibling agents.md) is reachable solely via links from its project page.
		// Test the filename directly: Eleventy sets an index file's fileSlug to its
		// parent directory name, so fileSlug is never "index" for these pages.
		eleventyExcludeFromCollections: (data) =>
			path.basename(data.page.inputPath) !== "index.md",
		// If an agents.md sits alongside this project's index.md, expose its URL so the
		// project page can link to the AI version at the bottom.
		agentsUrl: (data) => {
			if (data.page.fileSlug === "agents") return null;
			const dir = path.dirname(data.page.inputPath);
			if (!fs.existsSync(path.join(dir, "agents.md"))) return null;
			return `${data.page.url}agents/`;
		},
		// On an agents.md page, expose the sibling real project page's URL so the layout
		// can show a "this is a parody, see the real page" disclaimer.
		realUrl: (data) =>
			data.page.fileSlug === "agents"
				? data.page.url.replace(/agents\/$/, "")
				: null,
		// Header fields fall back to the sibling index.md when an agents page doesn't
		// define them itself, so an agents.md can override just the title (or nothing)
		// and inherit the rest. Uses `||` because absent fields arrive as "" (not
		// nullish). No-ops for regular pages (siblingIndexData is empty).
		title: (data) => data.title || siblingIndexData(data).title,
		description: (data) => data.description || siblingIndexData(data).description,
		github_url: (data) => data.github_url || siblingIndexData(data).github_url,
		project_url: (data) => data.project_url || siblingIndexData(data).project_url,
		image: (data) => data.image || siblingIndexData(data).image,
		iframe: (data) => data.iframe || siblingIndexData(data).iframe,
		// Resolve the header image to a URL. An agents.md shares its directory with the
		// sibling index.md, so its image lives one level up from the /agents/ URL; strip
		// the trailing "agents/" so the image resolves to the real project page's asset.
		imageUrl: (data) => {
			if (!data.image) return null;
			const base = data.page.fileSlug === "agents"
				? data.page.url.replace(/agents\/$/, "")
				: data.page.url;
			return `${base}${data.image}`;
		},
		codeContent: (data) => {
			if (!data.code) return null;
			const dir = path.dirname(data.page.inputPath);
			return fs.readFileSync(path.join(dir, data.code), "utf8");
		},
		codeContentHtml: async (data) => {
			if (!data.code) return null;
			const dir = path.dirname(data.page.inputPath);
			const content = fs.readFileSync(path.join(dir, data.code), "utf8");
			return await codeToHtml(content.trim(), { lang: "python", theme: SHIKI_THEME });
		},
	},
};
