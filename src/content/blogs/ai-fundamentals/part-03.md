# How AI Understands Meaning: Understanding Embeddings

In the previous blog, we understood how text is converted into tokens and how each token gets a numerical ID.

But there is one problem.

Let's say the word "dog" gets the ID 500 and the word "puppy" gets the ID 9421.

Does that mean these two words are completely different because their numbers are far apart?

Not really.

The problem is that token IDs are just identifiers. Their numerical values don't tell the model how closely two words are related.

So, how does AI understand the relationship between words?

That's where Embeddings come in.

## What are Embeddings?

Embeddings are numerical representations of data that capture useful information about its meaning and relationships.

In simple words, embeddings convert tokens or other data into a list of numbers called a vector.

Unlike token IDs, these vectors are designed to represent patterns and relationships learned by the model.

Let's understand this with an example.

## How do Embeddings work?

Imagine we have three words:

- Dog
- Puppy
- Airplane

Their token IDs might be completely unrelated.

But we know that a dog and a puppy are closely related, whereas an airplane is something entirely different.

An embedding model converts these words into vectors containing multiple numerical values.

For a simple illustration, let's imagine that each vector has only three values:

| Word | Value 1 | Value 2 | Value 3 |
|---|---|---|---|
| Dog | 0.9 | 0.9 | 0.0 |
| Puppy | 0.8 | 0.8 | 0.0 |
| Airplane | 0.0 | 0.0 | 1.0 |

These numbers are just simplified example values, not actual embeddings.

The important thing to notice is that the vectors for "dog" and "puppy" are similar, while the vector for "airplane" is very different.

In real embedding models, the dimensions are learned from data. They don't usually represent simple human-defined features like whether something has a tail or can fly.

## How does AI identify similarity?

Once we have these vectors, we can compare them mathematically.

One common method is called Cosine Similarity.

It helps us measure how similar the directions of two vectors are.

If two vectors point in similar directions, their similarity score is generally high. If they point in very different directions, the score is lower.

Another commonly used method is the dot product.

Using these mathematical operations, systems can identify which words, sentences, or documents are more closely related in meaning.

## Where are Embeddings useful?

Let's take a real-world example.

Imagine you're using a company's search system and you search for:

"How can I get my medical expenses refunded?"

But the company's document contains this sentence:

"Employees can apply for medical reimbursement."

The words are different, but the meaning is almost the same.

A normal keyword-based search might not identify the connection properly.

However, an embedding-based search can convert both sentences into vectors and compare their similarity.

Since their meanings are related, the system can identify the relevant document.

This is one of the reasons embeddings are very useful in modern AI applications.

## One important thing to remember

Embeddings are not just numerical IDs.

Token IDs identify tokens, whereas embeddings represent learned relationships and patterns in numerical form.

This allows AI systems to work with meaning and similarity instead of depending only on exact word matches.

But now another question comes up.

If we can convert sentences and documents into vectors, where do we store all these vectors? And how do we search through millions of them efficiently?

That's where Vector Databases come into the picture.
