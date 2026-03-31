let currentSession = null;
let allUnits = [];

async function generateMaterial() {
  const syllabusText = document.getElementById("syllabus").value.trim();
  const subject = document.getElementById("subject").value;

  const output = document.getElementById("output");
  const loading = document.getElementById("loading");
  const currentTopicSpan = document.getElementById("currentTopic");

  if (!syllabusText) {
    alert("Enter syllabus text!");
    return;
  }

  const action = currentSession ? "next" : "first";

  output.innerHTML = `<div>🔍 Generating...</div>`;
  loading.classList.remove("hidden");

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        syllabus: syllabusText,
        subject: subject,
        action: action
      })
    });

    const data = await response.json();
    loading.classList.add("hidden");

    if (data.success) {

      currentSession = true;

      allUnits.push({
        unit: data.unit,
        notes: data.notes
      });

      if (currentTopicSpan) {
        currentTopicSpan.textContent = `Unit ${data.unit}`;
      }

      renderAllUnits();

    } else {
      output.innerHTML = `<div style="color:red;">Error: ${data.message}</div>`;
    }

  } catch (error) {
    loading.classList.add("hidden");
    output.innerHTML = `<div style="color:red;">Server error</div>`;
  }
}

function generateNextUnit() {
  if (!currentSession) {
    alert("Generate first!");
    return;
  }
  generateMaterial();
}

function resetSession() {
  currentSession = null;
  allUnits = [];
  document.getElementById("output").innerHTML = "";
  document.getElementById("currentTopic").textContent = "";
}

async function approveMaterial() {
  if (allUnits.length === 0) {
    alert('Generate materials first!');
    return;
  }
  const subject = document.getElementById('subject').value || 'Unnamed';
  const output = document.getElementById('output');
  const loading = document.getElementById('loading');
  
  loading.classList.remove('hidden');
  loading.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Approving material...';

  try {
    const htmlContent = output.innerHTML;
    const response = await fetch('/api/approve-material', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject, html: htmlContent })
    });
    
    const data = await response.json();
    loading.classList.add('hidden');
    
    if (data.success) {
      alert('Material approved and saved to Xerox dashboard!');
    } else {
      alert('Approval failed: ' + data.message);
    }
  } catch (error) {
    loading.classList.add('hidden');
    alert('Approval error: ' + error.message);
  }
}

// ✅ RENDER FUNCTION
function renderAllUnits() {
  const output = document.getElementById("output");
  output.innerHTML = "";

  allUnits.forEach((item) => {
    const div = document.createElement("div");

    div.innerHTML = `
      ${formatNotes(item.notes)}
      <hr/>
    `;

    output.appendChild(div);
  });
}

// ✅ FORMAT NOTES
function formatNotes(text) {
  return text

    // UNIT TITLE
    .replace(/^UNIT (.+)$/gm,
  '<h2 style="color:#1e3a8a;font-weight:bold;margin-top:25px;">UNIT $1</h2>'
)

    // TOPIC HEADINGS
    // 📌 TOPIC HEADINGS (NEW FIX)
    .replace(/📌 (.*)/g,
      (_, title) => `<h3 style="color:#ff0000;margin-top:20px;">📌 ${title}</h3>`
    )

    // Definition
    .replace(/Definition:/gi,
      '<span style="color:#059669;font-weight:bold;">Definition:</span>'
    )

    // Explanation
    .replace(/Explanation:/gi,
      '<span style="color:#d97706;font-weight:bold;">Explanation:</span>'
    )

    // Key Points
    .replace(/Key Points:/gi,
      '<span style="color:#dc2626;font-weight:bold;">Key Points:</span><ul style="padding-left:20px;">'
    )

    // Bullet points
    .replace(/- /g, '<li style="margin-bottom:5px;">')

    // Applications
    .replace(/Applications:/gi,
      '</ul><span style="color:#2563eb;font-weight:bold;">Applications:</span><ul style="padding-left:20px;">'
    )

    // Conclusion
    .replace(/Conclusion:/gi,
      '</ul><span style="color:#7c3aed;font-weight:bold;">Conclusion:</span>'
    )

    // Separator
    .replace(/---/g, '<hr style="margin:25px 0;">')

    // Line breaks
    .replace(/\n\n/g, '<br><br>')
    .replace(/\n/g, '<br>');
}

// ✅ FIXED DOWNLOAD - SERVER-SIDE PUPPETEER (Rich HTML + Styles)
async function downloadPDF() {
  const output = document.getElementById("output");
  const subject = document.getElementById("subject").value || "Study_Notes";
  const loadingEl = document.getElementById("loading");

  if (!output.innerHTML.trim()) {
    alert("Generate content first!");
    return;
  }

  loadingEl.classList.remove("hidden");
  loadingEl.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating PDF...';

  try {
    const response = await fetch('/api/download-pdf', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        html: output.innerHTML,
        subject: subject
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Server error (${response.status}): ${errorText}`);
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${subject.replace(/[^a-zA-Z0-9]/g, '_')}_Notes.pdf`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    alert('PDF downloaded successfully!');
  } catch (error) {
    console.error('Download error:', error);
    alert('Download failed: ' + error.message);
  } finally {
    loadingEl.classList.add("hidden");
    loadingEl.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating...';
  }
}
