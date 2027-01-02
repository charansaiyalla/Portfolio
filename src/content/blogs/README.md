# Blog posts

Every post of the Technical Blogs page is a Markdown file in this folder.
The README files are not posts; they are left out of the blog.

## Series

| Series | Folder | Category | Parts |
|---|---|---|---|
| Backend Engineering | `backend-engineering/` | Backend Development | 31 planned |
| AI Fundamentals | `ai-fundamentals/` | AI / ML | 13 |

Each series is numbered on its own: 01 to 31 for Backend Engineering, 01
to 13 for AI Fundamentals. Backend Engineering is shown first on the
Blogs page. The series and their order are set in `BLOG_SERIES` in
`src/config/blogs.ts`.

The Blogs page shows a filter for a category only once it has a post, so
a new category appears with its first post. The pill next to the count
sorts the blogs: series order, newest first or oldest first.

## Adding a part of a series

1. Write it as `part-NN.md` in the series' folder, for example
   `backend-engineering/part-02.md`.
2. In `src/config/blogs.ts`, add a line to `BLOGS`:

   ```ts
   backendEngineering(2, {
     slug: 'principles-of-backend-engineering',
     title: 'The title, without its number',
     description: 'One or two sentences for the card.',
     tags: ['Backend'],
     date: '2027-01-15',
     readingMinutes: 8,
   }),
   ```

   For AI Fundamentals, use `aiFundamentals(n, { ... })` the same way.

The number ("02."), the category and the series label are added for you.
The post then shows up on `/blogs`, in the search and under its filters,
opens at `/blogs/<slug>`, and is linked from the parts before and after
it. No page needs to be made for it. Only listed posts appear, so the
parts not written yet stay off the site.

Reading time: about 220 words a minute (`wc -w` counts the words).

## Adding a post on its own

Write `my-post.md` here and add an entry with `file: 'my-post.md'` and a
`category` (see the example at the end of `BLOGS`).

## Writing the Markdown

- The title, description, date and reading time come from `blogs.ts`.
  The file may start with the numbered title as a `# Heading`; the page
  shows the title from `blogs.ts` in its place.
- Use `###` (or `##`) for sections, and bold lines such as
  `**1. Domain Name and DNS**` for steps inside a section.
- Supported: paragraphs, **bold**, *italic*, `inline code`, links, lists
  (also nested and numbered), tables, code blocks with a language
  (```` ```js ````), block quotes, horizontal rules and images.
- Links to other sites open in a new tab; links to `/blogs/...` stay in
  the site.
- Images: put them in `public/blogs/` and link them as
  `![What the image shows](/blogs/picture.png)`.

## Writing style

The posts are my own learning notes: explaining what I understood about a
concept to another person, so beginners can follow too. Not research
papers or formal documentation.

- Simple, natural, conversational English; step by step.
- Practical, relatable examples (Instagram likes, a server on AWS, ...).
- Clear section headings and paragraphs of reasonable length.
- Bullet points or tables only where they really help.
- Explain each technical term the first time it appears.
- No filler and no needless complexity, but technically accurate.
- Connect the topic to the previous or next one where it fits.

Structure:

1. The numbered title (`01. ...`).
2. An introduction: what the concept is and why it matters.
3. The main sections explaining it.
4. Practical examples and real-world uses.
5. `What Have We Learned?`: a short recap.
6. `What's Next?`: a natural lead into the next concept, when known.
