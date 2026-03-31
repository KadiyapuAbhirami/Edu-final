from flask import Flask, request, jsonify
from processor import generate_notes_from_syllabus
import traceback

app = Flask(__name__)

@app.route("/generate", methods=["POST"])
def generate():
    try:
        data = request.get_json()

        # Validate request body
        if not data:
            return jsonify({
                "success": False,
                "error": "Request body is missing or invalid JSON"
            }), 400

        syllabus = data.get("syllabus")

        if not syllabus:
            return jsonify({
                "success": False,
                "error": "No syllabus provided"
            }), 400

        if not isinstance(syllabus, str):
            return jsonify({
                "success": False,
                "error": "Syllabus must be a string"
            }), 400

        # Generate notes
        result = generate_notes_from_syllabus(syllabus)

        return jsonify({
            "success": True,
            "message": "Notes generated successfully",
            "data": result
        }), 200

    except Exception as e:
        print("ERROR:", str(e))
        traceback.print_exc()

        return jsonify({
            "success": False,
            "error": "Internal server error",
            "details": str(e)
        }), 500


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "AI Notes Generator API is running 🚀",
        "endpoints": {
            "/generate": "POST - Generate notes from syllabus"
        }
    })


if __name__ == "__main__":
    app.run(debug=True, port=5001)