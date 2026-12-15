import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeHighlight from "rehype-highlight";
import rehypeStringify from "rehype-stringify";

const postsDirectory = path.join(process.cwd(), "content/posts");

export interface TocItem {
  id: string;
  text: string;
  level: number;
}

export interface PostMeta {
  slug: string;
  title: string;
  date: string;
  category: string;
  tags: string[];
  summary: string;
  image?: string;
  featured?: boolean;
  draft?: boolean;
  hidden?: boolean;
  readingTime: string;
}

export interface PostDetail extends PostMeta {
  contentHtml: string;
  rawContent: string;
  toc: TocItem[];
}

export interface PostStudioItem extends PostMeta {
  rawContent: string;
}

function calculateReadingTime(content: string): string {
  const words = content.trim().split(/\s+/).length;
  const minutes = Math.max(1, Math.ceil(words / 180));
  return `${minutes} min read`;
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s\uAC00-\uD7A3-]/g, "")
    .replace(/\s+/g, "-");
}

function extractToc(markdown: string): TocItem[] {
  const lines = markdown.split(/\r?\n/);
  const toc: TocItem[] = [];
  let inCodeBlock = false;

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = line.match(/^(#{2,3})\s+(.+)$/);
    if (match) {
      const level = match[1].length;
      const rawText = match[2].replace(/[`*_~[\]]/g, "").trim();
      const id = slugifyHeading(rawText);
      toc.push({ id, text: rawText, level });
    }
  }

  return toc;
}

export function getAllPosts(options: { includeDrafts?: boolean } = {}): PostMeta[] {
  const { includeDrafts = false } = options;
  if (!fs.existsSync(postsDirectory)) {
    return [];
  }

  const fileNames = fs
    .readdirSync(postsDirectory)
    .filter((file) => file.endsWith(".md") || file.endsWith(".mdx"));

  const allPostsData: PostMeta[] = [];

  for (const fileName of fileNames) {
    const slug = fileName.replace(/\.(md|mdx)$/, "");
    const fullPath = path.join(postsDirectory, fileName);
    const fileContents = fs.readFileSync(fullPath, "utf8");

    const { data, content } = matter(fileContents);
    const isDraft = Boolean(data.draft) || Boolean(data.hidden);

    if (!includeDrafts && isDraft) {
      continue;
    }

    allPostsData.push({
      slug,
      title: data.title ?? slug,
      date: data.date ?? "2026-11-12",
      category: data.category ?? "Dev",
      tags: Array.isArray(data.tags) ? data.tags : [],
      summary: data.summary ?? "",
      image: typeof data.image === "string" ? data.image : undefined,
      featured: Boolean(data.featured),
      draft: isDraft,
      hidden: isDraft,
      readingTime: calculateReadingTime(content),
    });
  }

  return allPostsData.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getAllStudioPosts(): PostStudioItem[] {
  if (!fs.existsSync(postsDirectory)) {
    return [];
  }

  const fileNames = fs
    .readdirSync(postsDirectory)
    .filter((file) => file.endsWith(".md") || file.endsWith(".mdx"));

  const posts: PostStudioItem[] = [];

  for (const fileName of fileNames) {
    const slug = fileName.replace(/\.(md|mdx)$/, "");
    const fullPath = path.join(postsDirectory, fileName);
    const fileContents = fs.readFileSync(fullPath, "utf8");

    const { data, content } = matter(fileContents);
    const isDraft = Boolean(data.draft) || Boolean(data.hidden);

    posts.push({
      slug,
      title: data.title ?? slug,
      date: data.date ?? "2026-11-12",
      category: data.category ?? "Dev",
      tags: Array.isArray(data.tags) ? data.tags : [],
      summary: data.summary ?? "",
      image: typeof data.image === "string" ? data.image : undefined,
      featured: Boolean(data.featured),
      draft: isDraft,
      hidden: isDraft,
      readingTime: calculateReadingTime(content),
      rawContent: content,
    });
  }

  return posts.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export async function getPostBySlug(
  slug: string,
  options: { includeDrafts?: boolean } = {}
): Promise<PostDetail | null> {
  const mdPath = path.join(postsDirectory, `${slug}.md`);
  const mdxPath = path.join(postsDirectory, `${slug}.mdx`);
  const fullPath = fs.existsSync(mdPath)
    ? mdPath
    : fs.existsSync(mdxPath)
    ? mdxPath
    : null;

  if (!fullPath) {
    return null;
  }

  const fileContents = fs.readFileSync(fullPath, "utf8");
  const { data, content } = matter(fileContents);

  const isDraft = Boolean(data.draft) || Boolean(data.hidden);
  if (!options.includeDrafts && isDraft && process.env.NODE_ENV === "production") {
    return null;
  }

  const processedContent = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeHighlight)
    .use(rehypeStringify)
    .process(content);

  const contentHtml = processedContent
    .toString()
    .replace(/<table(\b[^>]*)>/g, '<div class="cyber-table-wrap"><table$1>')
    .replace(/<\/table>/g, "</table></div>");
  const toc = extractToc(content);

  return {
    slug,
    title: data.title ?? slug,
    date: data.date ?? "2026-11-12",
    category: data.category ?? "Dev",
    tags: Array.isArray(data.tags) ? data.tags : [],
    summary: data.summary ?? "",
    image: typeof data.image === "string" ? data.image : undefined,
    featured: Boolean(data.featured),
    draft: isDraft,
    hidden: isDraft,
    readingTime: calculateReadingTime(content),
    contentHtml,
    rawContent: content,
    toc,
  };
}
