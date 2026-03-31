import requests
import random

OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "tinyllama"


def generate_content(topic):
    """
    Generate AI content for a given topic using Ollama local model with improved uniqueness.
    """

    # Different writing styles for variation
    styles = [
        "Explain in simple language with real-world analogies.",
        "Explain in detailed academic tone suitable for BTech students.",
        "Explain with industry-oriented examples and practical use cases.",
        "Explain step-by-step with conceptual clarity and depth."
    ]

    style = random.choice(styles)

    prompt = f"""
You are an expert BTech professor creating high-quality study material.

Topic: {topic}

Writing Style: {style}

IMPORTANT INSTRUCTIONS:
- Generate ORIGINAL and NON-REPETITIVE content
- Avoid generic explanations
- Include unique insights and examples
- Use technical depth where necessary
- Maintain clarity and structured formatting

REQUIRED STRUCTURE:

## Definition & Introduction (50+ words)
## Detailed Explanation (100+ words)
## Real-world Examples (at least 3 detailed examples)
## Advantages & Disadvantages
## Text Diagram / Flowchart (ASCII representation)
## Key Points (minimum 10-12 bullet points)
## Exam Questions:
   - 5 MCQs
   - 3 Short Answer Questions
   - 2 Long Answer Questions

Make the content comprehensive (300+ words minimum).
Use proper Markdown formatting.
"""

    payload = {
        "model": MODEL_NAME,
        "prompt": prompt,
        "stream": False,
        "options": {
            "temperature": 0.8,
            "top_p": 0.9,
            "repeat_penalty": 1.1
        }
    }

    # Retry mechanism (to improve reliability)
    for attempt in range(2):
        try:
            response = requests.post(OLLAMA_URL, json=payload)

            print("STATUS CODE:", response.status_code)

            if response.status_code != 200:
                print("Error Response:", response.text)
                continue

            data = response.json()
            result = data.get("response", "").strip()

            if result:
                return result

        except Exception as e:
            print(f"Attempt {attempt+1} failed:", e)

    return "Error generating content after multiple attempts"

