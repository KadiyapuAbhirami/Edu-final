import requests

OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "tinyllama"   # better than tinyllama (you can also use mistral)

def generate_real_content(topic, subject):
    prompt = f"""
You are an expert BTech professor.

Topic: {topic}
Subject: {subject}

IMPORTANT INSTRUCTIONS:
- Write a formal textbook-style definition
- Avoid generic sentences
- Be specific and technical
- Explain concepts in depth
- Include real-world examples
- Include advantages and disadvantages
- Add key points

Structure:
1. Definition (clear and precise)
2. Detailed Explanation
3. Real-world Examples
4. Advantages
5. Disadvantages
6. Key Points (bullet points)

Minimum 300 words. Make content unique and not repetitive.
"""

    payload = {
        "model": MODEL_NAME,
        "prompt": prompt,
        "stream": False
    }

    try:
        response = requests.post(OLLAMA_URL, json=payload, timeout=120)

        if response.status_code == 200:
            data = response.json()
            return data.get("response", "No response from model")
        else:
            return f"Error: {response.status_code} - {response.text}"

    except requests.exceptions.Timeout:
        return "Error: Request timed out"
    except requests.exceptions.ConnectionError:
        return "Error: Cannot connect to Ollama. Is it running?"
    except Exception as e:
        return f"Unexpected error: {str(e)}"

def generate_notes_from_syllabus(syllabus):
    """
    Stub to prevent ImportError in app.py. Returns simple parsed syllabus for stability.
    """
    units = syllabus.split('UNIT')[1:] if 'UNIT' in syllabus.upper() else [syllabus]
    result = {}
    for i, unit in enumerate(units, 1):
        result[f"UNIT{i}"] = f"Study material for {unit.strip()[:100]}..."
    return result

