# AI Can't Read Words: Understanding Tokens

In the previous blog, we understood that Large Language Models generate responses by predicting what comes next.

But there is something important we haven't discussed yet.

When we type a sentence into ChatGPT, does the model directly read the words just like we do?

Actually, no. Before the text reaches the model, it is converted into something called Tokens.

Let's understand what they are.

## What are Tokens?

Tokens are small pieces of text that an AI model uses to process language.

A token can be a complete word, part of a word, punctuation, or even a space combined with text.

For example, consider the word "playing".

A tokenizer might split it into two pieces:

- play
- ing

Similarly, a sentence like "This is unbelievable!" might be split into multiple tokens.

So, one token does not always mean one complete word.

## How does text become Tokens?

Whenever we enter a sentence into an AI application, it goes through a process called tokenization.

Let's understand it step by step.

Suppose we enter:

"Hello, how are you?"

The process looks something like this:

1. Text: We enter our sentence.
2. Tokenization: The tokenizer breaks the sentence into smaller pieces.
3. Token IDs: Each token is mapped to a numerical ID from the model's vocabulary.
4. Model processing: The model processes these numerical representations to generate a response.

The important thing here is that AI models work with numerical representations rather than directly processing human-readable words.

## Does every AI model use the same Tokens?

No.

Different models can use different tokenizers and vocabularies.

For example, ChatGPT, Claude, and Llama may split the same sentence differently.

One model might consider a particular word as one token, while another model might divide it into multiple tokens.

So, tokenization depends on the model being used.

## Why are Tokens important?

There are two important reasons why we need to understand tokens.

### 1. Context Window

AI models have a limit on how much text they can process in a single interaction. This limit is measured in tokens.

So, when we provide a very long document or have a long conversation, it consumes more tokens.

### 2. API Pricing

When we use AI models through APIs, the cost is often calculated based on the number of input and output tokens.

That means more tokens can result in higher usage costs.

## Does an AI model search the internet for every word?

No.

Tokenization is simply the process of converting text into smaller pieces and mapping them to numerical IDs.

The model then uses its learned patterns to process the input and generate a response. Internet search is a separate capability that can be connected to an AI application.

## Let's connect everything

Now we understand that an LLM doesn't directly process our words as humans do.

First, our text is broken into tokens. Those tokens are converted into numerical IDs, and the model processes them to generate a response.

But there is another interesting question.

If every token is converted into a number, how does the model understand that two different words like "dog" and "puppy" are related?

That's where Embeddings come into the picture.
