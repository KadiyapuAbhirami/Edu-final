@echo off
cd /d %~dp0

echo Starting Python AI Engine...

python -m venv venv

call venv\Scripts\activate

echo Installing dependencies...
pip install -r requirements.txt

echo Running Flask server...
python app.py