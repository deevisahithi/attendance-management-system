from flask import Flask, request, jsonify
from flask_cors import CORS
import json, os, math
from datetime import date

app = Flask(__name__)
CORS(app)

DATA_FILE = "data.json"

if os.path.exists(DATA_FILE):
    with open(DATA_FILE, "r") as f:
        DATA = json.load(f)
else:
    DATA = {"attendance": {}, "locks": {}}

ATTENDANCE = DATA["attendance"]
LOCKS = DATA["locks"]

def save():
    with open(DATA_FILE, "w") as f:
        json.dump(DATA, f, indent=2)

teacher = {"username": "teacher", "password": "admin123"}

BRANCHES = {
    "CSE": [chr(i) for i in range(65, 80)],
    "CSE_AIML": [chr(i) for i in range(65, 80)],
    "CSE_DS": [chr(i) for i in range(65, 80)],
    "CSE_CYBER": [chr(i) for i in range(65, 80)],
    "FOOD_TECH": [chr(i) for i in range(65, 80)],
    "AGRICULTURE": [chr(i) for i in range(65, 80)],
    "PHARMACY": [chr(i) for i in range(65, 80)],
    "BBA": [chr(i) for i in range(65, 80)],
    "BCA": [chr(i) for i in range(65, 80)]
}

STUDENTS = {}
start = 1
for branch in BRANCHES:
    for sec in BRANCHES[branch]:
        STUDENTS[f"{branch}-{sec}"] = [
            f"21{branch[:3]}{str(i).zfill(3)}"
            for i in range(start, start + 60)
        ]
        start += 60

@app.route("/teacher-login", methods=["POST"])
def teacher_login():
    d = request.json
    return jsonify(success=d["username"] == teacher["username"] and d["password"] == teacher["password"])

@app.route("/student-login", methods=["POST"])
def student_login():
    reg = request.json["reg"]
    return jsonify(success=any(reg in s for s in STUDENTS.values()))

@app.route("/update-teacher", methods=["POST"])
def update_teacher():
    d = request.json
    teacher["username"] = d["username"]
    teacher["password"] = d["password"]
    return jsonify(success=True)

@app.route("/branches")
def branches():
    return jsonify(BRANCHES)

@app.route("/students/<branch>/<section>")
def students(branch, section):
    return jsonify(STUDENTS.get(f"{branch}-{section}", []))

@app.route("/submit-attendance", methods=["POST"])
def submit_attendance():
    d = request.json
    today = date.today().isoformat()

    lock = f"{d['branch']}-{d['section']}-{d['subject']}-{d['period']}-{today}"
    if lock in LOCKS:
        return jsonify(success=False, message="Attendance already marked today")

    LOCKS[lock] = True

    for reg, status in d["records"].items():
        ATTENDANCE.setdefault(reg, {})
        ATTENDANCE[reg].setdefault(d["subject"], [])
        ATTENDANCE[reg][d["subject"]].append({
            "date": today,
            "period": d["period"],
            "status": status
        })

    save()
    return jsonify(success=True)

@app.route("/student-attendance/<reg>")
def student_attendance(reg):
    from_date = request.args.get("from")
    to_date = request.args.get("to")

    result = {}
    for subject, recs in ATTENDANCE.get(reg, {}).items():
        filtered = [
            r for r in recs
            if (not from_date or r["date"] >= from_date)
            and (not to_date or r["date"] <= to_date)
        ]

        total = len(filtered)
        present = sum(1 for r in filtered if r["status"] == "Present")
        percentage = round((present / total) * 100, 2) if total else 0
        required = 0 if percentage >= 75 else math.ceil((0.75 * total - present) / 0.25)

        result[subject] = {
            "present": present,
            "total": total,
            "percentage": percentage,
            "required": required,
            "parent_alert": percentage < 75
        }

    return jsonify(result)

app.run(debug=True)
