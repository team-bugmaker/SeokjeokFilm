from flask import Flask, request, jsonify
import os

app = Flask(__name__)

UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

@app.route("/api/upload", methods=["POST"])
def upload():
    file = request.files.get("file")
    file_type = request.form.get("type")

    if not file or file_type not in ["photo", "video"]:
        return jsonify({"error": "Bad Request // 다시 제대로 보고 오거라 에송이 ㅋㅋㅎㅋ"}), 400

    filename = file.filename

    if file_type == "photo":
        extension = ".jpg"
    else:
        extension = ".webm"

    filename = os.path.basename(filename)

    if not filename.endswith(extension):
        return jsonify({"error": "Wrong File Form // 파일 형식이 이상해오;;"}), 400

    file.save(os.path.join(UPLOAD_FOLDER, filename))

    return jsonify({
        "success": True,
        "filename": filename
    })