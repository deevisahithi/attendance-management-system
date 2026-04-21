const api = "http://127.0.0.1:5000";
let branch, section, studentsDiv;

document.addEventListener("DOMContentLoaded", () => {

  if (teacherBtn = document.getElementById("teacherBtn")) teacherBtn.onclick = teacherLogin;
  if (studentBtn = document.getElementById("studentBtn")) studentBtn.onclick = studentLogin;

  branch = document.getElementById("branch");
  section = document.getElementById("section");
  studentsDiv = document.getElementById("students");

  if (branch && section) {
    loadBranches();
    branch.onchange = loadSections;
    section.onchange = loadStudents;
  }

  if (submitBtn = document.getElementById("submitBtn")) submitBtn.onclick = submitAttendance;
  if (updateBtn = document.getElementById("updateBtn")) updateBtn.onclick = updateTeacher;

  if (document.getElementById("table")) loadStudentAttendance();
});

function teacherLogin() {
  fetch(api + "/teacher-login", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({username: tuser.value, password: tpass.value})
  }).then(r => r.json()).then(d => d.success ? location.href="teacher.html" : alert("Invalid Teacher"));
}

function studentLogin() {
  if (sreg.value !== spass.value) return alert("Password must be Reg No");
  fetch(api + "/student-login", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({reg: sreg.value})
  }).then(r => r.json()).then(d => {
    if (d.success) {
      localStorage.setItem("reg", sreg.value);
      location.href = "student.html";
    } else alert("Invalid Student");
  });
}

function loadBranches() {
  fetch(api + "/branches").then(r => r.json()).then(data => {
    branch.innerHTML = "";
    for (let b in data) branch.innerHTML += `<option>${b}</option>`;
    loadSections();
  });
}

function loadSections() {
  fetch(api + "/branches").then(r => r.json()).then(data => {
    section.innerHTML = "";
    data[branch.value].forEach(s => section.innerHTML += `<option>${s}</option>`);
    loadStudents();
  });
}

function loadStudents() {
  fetch(`${api}/students/${branch.value}/${section.value}`).then(r => r.json()).then(list => {
    studentsDiv.innerHTML = "";
    list.forEach(reg => studentsDiv.innerHTML += `<label><input type="checkbox" value="${reg}"> ${reg}</label>`);
  });
}

function submitAttendance() {
  let records = {};
  document.querySelectorAll("#students input").forEach(c => records[c.value] = c.checked ? "Absent" : "Present");

  fetch(api + "/submit-attendance", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
      subject: subject.value,
      period: period.value,
      branch: branch.value,
      section: section.value,
      records
    })
  }).then(r => r.json()).then(d => alert(d.success ? "Attendance Submitted" : d.message));
}

function updateTeacher() {
  fetch(api + "/update-teacher", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({username: newuser.value, password: newpass.value})
  }).then(() => alert("Updated"));
}

function loadStudentAttendance() {
  let reg = localStorage.getItem("reg");
  let from = fromDate?.value;
  let to = toDate?.value;

  let url = `${api}/student-attendance/${reg}`;
  if (from || to) url += `?from=${from || ""}&to=${to || ""}`;

  fetch(url).then(r => r.json()).then(data => {
    table.innerHTML = "";
    for (let s in data) {
      let d = data[s];
      table.innerHTML += `
        <tr>
          <td>${s}</td>
          <td>${d.present}</td>
          <td>${d.total}</td>
          <td>${d.percentage}%</td>
          <td class="${d.parent_alert ? 'alert' : 'ok'}">
            ${d.parent_alert ? "⚠ Parent Alert" : "✔ Safe"}
          </td>
        </tr>`;
    }
  });
}
