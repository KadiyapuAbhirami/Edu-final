from processor import generate_notes_from_syllabus
import json

syllabus = """
UNIT 1: Introduction to AI, Intelligent Agents, Problem Formulation
UNIT 2: Searching, Breadth First Search, Depth First Search
UNIT 3: Knowledge Representation, Predicate Logic
UNIT 4: Reasoning, Probability, Bayes Theorem
UNIT 5: Machine Learning, Neural Networks
"""

data = generate_notes_from_syllabus(syllabus)

# Pretty print output
print(json.dumps(data, indent=4))