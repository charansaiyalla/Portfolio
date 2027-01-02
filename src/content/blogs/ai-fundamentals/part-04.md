# Where Does AI Store Its Memories? Understanding Vector Databases

In the previous blog, we understood what embeddings are and how they help AI systems identify similarities between different words and sentences.

We also learned that embeddings represent information as numerical vectors.

But imagine a company has thousands of documents containing employee details, company policies, technical documentation, and other information.

If we convert all these documents into embeddings, where do we store them? And how do we quickly find the information we need?

That's where Vector Databases come into the picture.

## What Is a Vector Database?

A Vector Database is a database designed to store, organize, and search through numerical vectors called embeddings.

We already know that embeddings represent the meaning of data using numbers.

A normal database generally stores information such as names, numbers, dates, and other structured data.

But a Vector Database is specially designed to work with embeddings and find information based on similarity rather than depending only on exact keyword matches.

## How Does a Vector Database Work?

Let's understand this with a simple example.

Imagine a company has a knowledge base containing thousands of documents:

- Employee leave policies
- Work-from-home policies
- HR guidelines
- Technical documentation
- Company rules

First, these documents are converted into embeddings using an embedding model.

Then, those embeddings are stored in a Vector Database along with useful information called metadata.

Metadata is simply additional information about the stored data.

For example, a document's metadata might contain its title, category, department, or source.

Now, whenever someone searches for something, the search query is also converted into an embedding.

The Vector Database compares this query embedding with the stored embeddings and finds the most similar results.

Finally, it returns the relevant information.

## How Is It Different from Normal Search?

Let's understand the difference with an example.

Imagine you search for:

"Can I work remotely?"

But the company's document contains:

"Employees are allowed to work from home under certain conditions."

A normal keyword search might struggle because the exact words are different.

However, a Vector Database can compare the embeddings of both sentences and identify that they have similar meanings.

This is called Semantic Search.

Semantic search focuses on the meaning of the query rather than only matching the exact words.

For example, it can also identify relationships like:

- Coffee and beverages
- Doctor and hospital
- Car and vehicle

Even when the exact words are different, their meanings can be related.

## How Do Embedding Models and Vector Databases Work Together?

One important thing to understand is that an embedding model and a Vector Database are not the same thing.

They have different responsibilities.

**Embedding Model:**

Its job is to convert text, images, or other supported data into numerical vectors.

**Vector Database:**

Its job is to store those vectors, organize them, and efficiently search for similar vectors.

Think of it this way:

The embedding model creates the numerical representation, while the Vector Database stores and helps us find it.

Some popular Vector Database technologies include Pinecone, Weaviate, and Milvus.

## What Have We Learned?

So far, we have understood:

- Embeddings: Convert information into numerical vectors that capture useful relationships and similarities.
- Vector Database: Stores and searches through those vectors to find information based on similarity.
- Semantic Search: Finds information based on meaning instead of relying only on exact keyword matches.

But now let's think about another problem.

What if a company wants to build its own AI chatbot that can answer questions using private company documents?

We cannot expect a general-purpose LLM to automatically know everything inside those documents.

So, how can we connect our private data to an LLM without retraining the entire model?

That's where RAG (Retrieval-Augmented Generation) comes into the picture. Let's understand it in the next blog.
