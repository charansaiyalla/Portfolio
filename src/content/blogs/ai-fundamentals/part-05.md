# How to Give ChatGPT Your Private Data: Understanding RAG

In the previous blog, we understood how Vector Databases store embeddings and help us find information based on similarity.

But let's consider a real-world problem.

Imagine a company wants to build an AI chatbot for its employees. The chatbot should answer questions about company policies, employee benefits, leave rules, and internal documentation.

The problem is that a general-purpose LLM doesn't automatically know the company's private information.

So, how can we make an LLM answer questions using our own data?

Do we need to train the entire model again using all our company documents?

Actually, no. There is a much more practical approach called RAG.

## What Is RAG?

RAG stands for Retrieval-Augmented Generation.

In simple words, RAG is a technique that allows an LLM to retrieve relevant information from external sources and use that information to generate better answers.

Instead of expecting the model to know everything, we provide the relevant information whenever it is needed.

Let's understand how this works.

## How Does RAG Work?

Imagine we have a company with thousands of documents containing HR policies, technical documentation, employee guidelines, and other information.

We want to build an AI chatbot that can answer questions using these documents.

The RAG process generally has two main stages.

### 1. Preparing and Storing the Data

Before users start asking questions, we need to prepare the company documents.

This process usually involves:

1. Collecting Documents: We collect the required files, such as PDFs, Word documents, and text files.
2. Chunking: Large documents are divided into smaller pieces called chunks. This makes it easier to retrieve only the relevant information.
3. Creating Embeddings: Each chunk is converted into a numerical vector using an embedding model.
4. Storing: These vectors, along with their original text and metadata, are stored in a Vector Database.

Now, our company documents are ready to be searched.

### 2. Retrieving Information and Generating an Answer

Now imagine an employee asks:

"What is the company's work-from-home policy?"

The process works like this:

1. User Query: The employee enters a question.
2. Query Embedding: The question is converted into an embedding using the same embedding model or a compatible one.
3. Retrieval: The Vector Database searches for chunks that are most similar to the question.
4. Context Preparation: The relevant chunks are collected and added to the prompt.
5. Generation: The LLM uses the question and the retrieved information to generate an answer.

So, instead of answering only from what it learned during training, the model now has relevant company information available in its context.

## Why Do We Need Chunking?

You might be wondering why we divide large documents into smaller pieces.

Imagine a company has a 200-page employee handbook.

If someone asks a question about leave policies, we don't need to send the entire 200-page document to the LLM.

We only need the sections related to leave policies.

That's why documents are divided into smaller chunks.

The system can then retrieve only the relevant chunks instead of processing the entire document every time.

However, choosing the right chunk size is important. If chunks are too small, they might lose important context. If they are too large, they might contain unnecessary information.

## Is RAG a Tool or a Framework?

One important thing to understand is that RAG is not a single software tool that we simply download and use.

It is an approach or workflow that combines multiple components.

For example:

- An embedding model converts text into vectors.
- A Vector Database stores and retrieves those vectors.
- An LLM generates the final response.
- A retrieval process connects the relevant information to the model.

We can build this workflow using different tools and technologies depending on our requirements.

## Where Is RAG Used?

RAG is useful in many real-world applications.

For example:

- Company Chatbots: Answering questions using internal company documents.
- Customer Support: Finding answers from product documentation and support articles.
- Educational Platforms: Answering questions using textbooks and study materials.
- Document Search: Finding relevant information from large collections of files.

## What Have We Learned?

So far, we have understood:

- Embeddings: Convert information into numerical vectors.
- Vector Database: Stores and searches those vectors based on similarity.
- RAG: Retrieves relevant external information and provides it to an LLM so that it can generate a response using that information.

Now we understand how we can connect private data to an LLM.

But there is another interesting question.

We know how an LLM receives information and generates responses. But what is actually happening inside the model when it processes our text?

How does it identify relationships between words in a sentence and understand which words are important?

To understand that, we need to learn about the Transformer Architecture. Let's explore it in the next blog.
