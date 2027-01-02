/**
 * Technical Blogs: every post's details, in one place. The listing, its
 * search and category filters, each post's page and the Previous / Next
 * links are all built from this list.
 *
 * To publish a post:
 *   1. Write it in Markdown in src/content/blogs/ (see the README there).
 *      A part of a series goes in the series' folder as part-NN.md, for
 *      example src/content/blogs/backend-engineering/part-02.md.
 *   2. Add its details to BLOGS below.
 * It then appears in the listing, the search and its category, at
 * /blogs/<slug>. An entry whose file does not exist yet is left out (and
 * the browser console says so during development).
 */

/** The category filters, in the order shown (after "All" and the series
 *  filters). Add new ones here; `id` appears in the page's address
 *  (?category=), so keep it short and fixed. */
export const BLOG_CATEGORIES = [
  { id: 'ai-ml', label: 'AI / ML' },
  { id: 'backend', label: 'Backend Development' },
  { id: 'system-design', label: 'System Design' },
  { id: 'programming', label: 'Programming' },
  { id: 'devops', label: 'DevOps' },
  { id: 'other', label: 'Other' },
] as const;

export type BlogCategoryId = (typeof BLOG_CATEGORIES)[number]['id'];

/** A run of posts meant to be read in order, numbered 01, 02, ... within
 *  the series. */
export interface BlogSeries {
  /** Also the name of its folder in src/content/blogs/. */
  id: string;
  title: string;
  /** How many parts are planned. */
  parts: number;
  /** The category its parts are filed under. */
  category: BlogCategoryId;
  /** Also a filter of its own on the Blogs page, right after "All". Only
   *  when its parts do not already have a category to themselves, or the
   *  two filters would show the same posts. */
  filter?: boolean;
}

/**
 * The series, in the order the Blogs page shows them: the first one's
 * parts come first, in order, then the next series', then the posts on
 * their own, newest first.
 */
export const BACKEND_ENGINEERING: BlogSeries = {
  id: 'backend-engineering',
  title: 'Backend Engineering',
  parts: 31,
  category: 'backend',
};
export const AI_FUNDAMENTALS: BlogSeries = { id: 'ai-fundamentals', title: 'AI Fundamentals', parts: 13, category: 'ai-ml' };

export const BLOG_SERIES: readonly BlogSeries[] = [BACKEND_ENGINEERING, AI_FUNDAMENTALS];

export interface BlogMeta {
  /** The post's address: /blogs/<slug>. Lowercase words joined by hyphens;
   *  unique, and best never changed once published. */
  slug: string;
  /** Without its number: the page adds "01." for a part of a series. */
  title: string;
  /** One or two sentences, shown on the card and under the title. */
  description: string;
  category: BlogCategoryId;
  /** Extra words the search should find the post by. */
  tags: string[];
  /** Publication date, as YYYY-MM-DD. */
  date: string;
  /** Estimated reading time, in minutes (about 220 words a minute). */
  readingMinutes: number;
  /** The Markdown file, relative to src/content/blogs/. */
  file: string;
  /** Set for a part of a series (by the helpers below). */
  series?: { id: string; title: string; part: number; parts: number };
}

/** What a part of a series needs: the series fills in its category, file
 *  and number. */
type PartDetails = Omit<BlogMeta, 'file' | 'category' | 'series'>;

/** Part `part` of `series`: filed under the series' category, its Markdown
 *  in "<series>/part-NN.md" (part 1 in part-01.md). */
function seriesPart(series: BlogSeries, part: number, details: PartDetails): BlogMeta {
  return {
    ...details,
    category: series.category,
    file: `${series.id}/part-${String(part).padStart(2, '0')}.md`,
    series: { id: series.id, title: series.title, part, parts: series.parts },
  };
}

const backendEngineering = (part: number, details: PartDetails) => seriesPart(BACKEND_ENGINEERING, part, details);
export const aiFundamentals = (part: number, details: PartDetails) => seriesPart(AI_FUNDAMENTALS, part, details);

/** Every published post. Only posts listed here (and whose Markdown file
 *  exists) appear on the site. */
export const BLOGS: BlogMeta[] = [
  /*
   * Backend Engineering, 31 parts planned (Backend Development). Each part:
   * src/content/blogs/backend-engineering/part-NN.md, then a line here.
   */
  backendEngineering(1, {
    slug: 'understanding-backend-engineering',
    title: 'Understanding Backend Engineering: What Is a Backend and Why Do We Need It?',
    description:
      'Understand what a backend is, how requests travel from a browser to a server, and why backend logic cannot simply be handled by the frontend.',
    tags: ['Backend', 'Frontend', 'HTTP', 'DNS', 'Servers', 'AWS', 'Reverse Proxy', 'CORS'],
    date: '2027-01-01',
    readingMinutes: 6,
  }),
  // backendEngineering(2, { slug: '', title: '', description: '', tags: [], date: 'YYYY-MM-DD', readingMinutes: 0 }),

  /*
   * AI Fundamentals, 13 parts (AI / ML). Each part:
   * src/content/blogs/ai-fundamentals/part-NN.md (part-01.md to part-13.md),
   * then a line here.
   */
  aiFundamentals(1, {
    slug: 'chatgpt-isnt-magic-understanding-llms',
    title: "ChatGPT Isn't Magic: Understanding Large Language Models (LLMs)",
    description:
      'What an LLM is, why it is called large, how it generates an answer piece by piece, and why it is more than the autocomplete on our keyboards.',
    tags: ['LLM', 'Large Language Models', 'ChatGPT', 'Autocomplete', 'Tokens', 'Training Data', 'Generative AI'],
    date: '2027-01-01',
    readingMinutes: 2,
  }),
  aiFundamentals(2, {
    slug: 'ai-cant-read-words-understanding-tokens',
    title: "AI Can't Read Words: Understanding Tokens",
    description:
      'How text is broken into tokens and mapped to numerical IDs before a model processes it, and why tokens matter for context windows and API pricing.',
    tags: ['Tokens', 'Tokenization', 'Tokenizer', 'Token IDs', 'Vocabulary', 'Context Window', 'API Pricing', 'LLM'],
    date: '2027-01-01',
    readingMinutes: 2,
  }),
  aiFundamentals(3, {
    slug: 'how-ai-understands-meaning-understanding-embeddings',
    title: 'How AI Understands Meaning: Understanding Embeddings',
    description:
      'Why token IDs alone cannot show how words are related, how embeddings turn data into vectors that capture meaning, and how similarity search uses them.',
    tags: ['Embeddings', 'Vectors', 'Cosine Similarity', 'Dot Product', 'Semantic Search', 'Token IDs', 'Vector Databases'],
    date: '2027-01-01',
    readingMinutes: 3,
  }),
  aiFundamentals(4, {
    slug: 'where-does-ai-store-its-memories-understanding-vector-databases',
    title: 'Where Does AI Store Its Memories? Understanding Vector Databases',
    description:
      'Where embeddings are stored and how they are searched: what a vector database is, how semantic search differs from keyword search, and how it works with an embedding model.',
    tags: ['Vector Databases', 'Embeddings', 'Semantic Search', 'Metadata', 'Similarity Search', 'Pinecone', 'Weaviate', 'Milvus'],
    date: '2027-01-02',
    readingMinutes: 3,
  }),
  aiFundamentals(5, {
    slug: 'how-to-give-chatgpt-your-private-data-understanding-rag',
    title: 'How to Give ChatGPT Your Private Data: Understanding RAG',
    description:
      'How Retrieval-Augmented Generation lets an LLM answer from private documents without retraining: chunking, embeddings, retrieval and generation, step by step.',
    tags: ['RAG', 'Retrieval-Augmented Generation', 'Chunking', 'Embeddings', 'Vector Databases', 'LLM', 'Chatbots'],
    date: '2027-01-02',
    readingMinutes: 4,
  }),
  aiFundamentals(6, {
    slug: 'whats-actually-inside-an-llm-understanding-transformers',
    title: "What's Actually Inside an LLM? Understanding Transformers",
    description:
      'What the Transformer architecture is and how attention, positional information and feed-forward networks help an LLM understand the context of a sentence.',
    tags: ['Transformers', 'Attention', 'Self-Attention', 'Positional Encoding', 'Feed-Forward Network', 'Deep Learning', 'LLM'],
    date: '2027-01-02',
    readingMinutes: 3,
  }),
  // aiFundamentals(7, { slug: '', title: '', description: '', tags: [], date: 'YYYY-MM-DD', readingMinutes: 0 }),

  /*
   * A post on its own:
   * {
   *   slug: 'my-post',
   *   title: '',
   *   description: '',
   *   category: 'programming',
   *   tags: [],
   *   date: 'YYYY-MM-DD',
   *   readingMinutes: 0,
   *   file: 'my-post.md',
   * },
   */
];
