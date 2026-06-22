/* ===================================================
   AI Resume Analyzer — script.js
   Powered by Claude AI (Anthropic API)
=================================================== */

// ---- Particle canvas background ----
(function initParticles() {
  const canvas = document.getElementById('particles');
  const ctx = canvas.getContext('2d');
  let particles = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  function createParticle() {
    return {
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r: Math.random() * 1.5 + 0.5,
      alpha: Math.random() * 0.5 + 0.1
    };
  }

  for (let i = 0; i < 100; i++) particles.push(createParticle());

  function drawLines() {
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 120) {
          ctx.beginPath();
          ctx.strokeStyle = `rgba(0,200,255,${0.08 * (1 - dist / 120)})`;
          ctx.lineWidth = 0.5;
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
    }
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0,200,255,${p.alpha})`;
      ctx.fill();
    });
    drawLines();
    requestAnimationFrame(animate);
  }
  animate();
})();

// ---- Char counter ----
document.getElementById('resumeInput').addEventListener('input', function () {
  document.getElementById('charCount').textContent = this.value.length.toLocaleString();
});

// ---- Tab switching ----
function switchTab(tab, btn) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(el => el.classList.remove('active'));
  document.getElementById('tab-' + tab).classList.add('active');
  btn.classList.add('active');
}

// ---- Loading step animator ----
let stepTimer = null;
function animateSteps() {
  const steps = ['ls1', 'ls2', 'ls3', 'ls4', 'ls5'];
  let i = 0;
  stepTimer = setInterval(() => {
    if (i > 0) {
      document.getElementById(steps[i - 1]).className = 'ls-item done';
    }
    if (i < steps.length) {
      document.getElementById(steps[i]).className = 'ls-item active';
      i++;
    }
  }, 1800);
}
function resetSteps() {
  clearInterval(stepTimer);
  ['ls1','ls2','ls3','ls4','ls5'].forEach(id => {
    document.getElementById(id).className = 'ls-item';
  });
}

// ---- State transitions ----
function showLoading() {
  document.getElementById('emptyState').style.display = 'none';
  document.getElementById('resultsContent').style.display = 'none';
  document.getElementById('loadingState').style.display = 'block';
  animateSteps();
}

function showResults() {
  clearInterval(stepTimer);
  document.getElementById('loadingState').style.display = 'none';
  document.getElementById('resultsContent').style.display = 'block';
}

// ---- Score ring animation ----
function animateScore(score) {
  const circumference = 2 * Math.PI * 50; // r=50
  const ring = document.getElementById('ringFill');
  const numEl = document.getElementById('scoreNum');

  // Add gradient def to SVG if not present
  const svg = ring.closest('svg');
  if (!svg.querySelector('defs')) {
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `
      <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#00c8ff"/>
        <stop offset="100%" stop-color="#8b5cf6"/>
      </linearGradient>`;
    svg.insertBefore(defs, svg.firstChild);
  }
  ring.setAttribute('stroke', 'url(#ringGrad)');

  const filled = (score / 100) * circumference;
  ring.setAttribute('stroke-dasharray', `${filled} ${circumference - filled}`);

  // Count up animation
  let current = 0;
  const step = Math.ceil(score / 40);
  const interval = setInterval(() => {
    current = Math.min(current + step, score);
    numEl.textContent = current + '%';
    if (current >= score) clearInterval(interval);
  }, 30);

  // Color grade ring
  if (score >= 80) ring.style.stroke = '#10b981';
  else if (score >= 60) ring.style.stroke = '#f59e0b';
  else ring.style.stroke = '#ef4444';
  ring.style.transition = 'stroke-dasharray 1.5s cubic-bezier(.22,.61,.36,1)';
}

// ---- Grade helpers ----
function getGrade(score) {
  if (score >= 90) return { grade: 'A+', color: '#10b981', verdict: 'Exceptional! Your resume will pass most ATS filters and impress recruiters at first glance.' };
  if (score >= 80) return { grade: 'A', color: '#10b981', verdict: 'Strong resume. Minor tweaks will make it near-perfect for competitive roles.' };
  if (score >= 70) return { grade: 'B+', color: '#22d3ee', verdict: 'Good foundation. A few targeted improvements will significantly boost your interview chances.' };
  if (score >= 60) return { grade: 'B', color: '#f59e0b', verdict: 'Decent resume but missing key elements that ATS systems and recruiters look for.' };
  if (score >= 50) return { grade: 'C', color: '#f97316', verdict: 'Needs work. Several critical sections need strengthening before applying to competitive roles.' };
  return { grade: 'D', color: '#ef4444', verdict: 'Major revisions needed. Your resume may not pass automated screening systems.' };
}

// ---- Stored report data ----
let lastReport = null;

// ---- Main analyze function ----
async function analyzeResume() {
  const resume = document.getElementById('resumeInput').value.trim();
  const jobRole = document.getElementById('jobRole').value.trim();
  const jd = document.getElementById('jdInput').value.trim();

  if (!resume) {
    alert('Please paste your resume text first.');
    return;
  }
  if (!jobRole) {
    alert('Please enter a target job role for accurate analysis.');
    return;
  }

  const btn = document.getElementById('analyzeBtn');
  btn.disabled = true;
  btn.querySelector('.btn-text').textContent = 'Analyzing...';

  showLoading();

  const prompt = buildPrompt(resume, jobRole, jd);

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 3000,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const data = await response.json();
    const text = data.content.map(b => b.text || '').join('');
    const clean = text.replace(/```json|```/g, '').trim();
    const report = JSON.parse(clean);
    lastReport = report;

    renderResults(report, jobRole);

  } catch (err) {
    console.error(err);
    document.getElementById('loadingState').style.display = 'none';
    document.getElementById('emptyState').style.display = 'block';
    document.getElementById('emptyState').innerHTML = `
      <div class="empty-icon">⚠️</div>
      <div class="empty-title">Analysis Failed</div>
      <div class="empty-sub">${err.message}</div>`;
  } finally {
    btn.disabled = false;
    btn.querySelector('.btn-text').textContent = 'Analyze My Resume';
  }
}

// ---- Prompt builder ----
function buildPrompt(resume, jobRole, jd) {
  return `You are a senior technical recruiter and resume expert. Analyze the resume below for a ${jobRole} role.

RESUME:
${resume}

${jd ? `JOB DESCRIPTION:\n${jd}` : ''}

Return ONLY a valid JSON object with exactly this structure (no markdown fences):
{
  "ats_score": <integer 0-100>,
  "dimensions": {
    "keywords": <0-100>,
    "impact": <0-100>,
    "readability": <0-100>,
    "completeness": <0-100>
  },
  "overview": {
    "strengths": ["strength 1", "strength 2", "strength 3"],
    "critical_issues": ["issue 1", "issue 2"],
    "quick_wins": ["quick fix 1", "quick fix 2", "quick fix 3"]
  },
  "keywords": {
    "found": ["keyword1", "keyword2"],
    "missing": ["keyword1", "keyword2"],
    "jd_match_percent": <0-100 or null if no JD>
  },
  "sections": [
    {
      "name": "Experience",
      "score": <0-100>,
      "status": "good|warn|bad",
      "feedback": "specific feedback",
      "rewrite_example": {"before": "weak bullet from their resume", "after": "stronger rewrite"}
    },
    {
      "name": "Skills",
      "score": <0-100>,
      "status": "good|warn|bad",
      "feedback": "specific feedback",
      "rewrite_example": null
    },
    {
      "name": "Projects",
      "score": <0-100>,
      "status": "good|warn|bad",
      "feedback": "specific feedback",
      "rewrite_example": {"before": "weak project description", "after": "stronger rewrite"}
    },
    {
      "name": "Education",
      "score": <0-100>,
      "status": "good|warn|bad",
      "feedback": "specific feedback",
      "rewrite_example": null
    }
  ],
  "interview": {
    "likely_questions": [
      {"q": "question here", "hint": "how to answer based on their resume"},
      {"q": "question here", "hint": "how to answer based on their resume"},
      {"q": "question here", "hint": "how to answer based on their resume"}
    ],
    "red_flags": ["flag 1", "flag 2"],
    "talk_up": ["highlight 1", "highlight 2"]
  }
}`;
}

// ---- Render all results ----
function renderResults(r, jobRole) {
  showResults();

  // Score ring
  animateScore(r.ats_score);

  // Grade + verdict
  const g = getGrade(r.ats_score);
  const gradeEl = document.getElementById('scoreGrade');
  gradeEl.textContent = g.grade;
  gradeEl.style.color = g.color;
  document.getElementById('scoreVerdict').textContent = g.verdict;

  // Sub-bars
  const bars = document.getElementById('scoreBars');
  const dims = [
    ['Keywords', r.dimensions.keywords],
    ['Impact', r.dimensions.impact],
    ['Readability', r.dimensions.readability],
    ['Completeness', r.dimensions.completeness]
  ];
  bars.innerHTML = dims.map(([label, val]) => `
    <div class="bar-item">
      <div class="bar-label"><span>${label}</span><span>${val}%</span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${val}%"></div></div>
    </div>
  `).join('');

  // Overview tab
  document.getElementById('overviewContent').innerHTML = `
    ${card('✅', 'Strengths', 'good', `<ul>${r.overview.strengths.map(s=>`<li>${s}</li>`).join('')}</ul>`)}
    ${card('🚨', 'Critical Issues', 'bad', `<ul>${r.overview.critical_issues.map(s=>`<li>${s}</li>`).join('')}</ul>`)}
    ${card('⚡', 'Quick Wins — Fix These First', 'warn', `<ul>${r.overview.quick_wins.map(s=>`<li>${s}</li>`).join('')}</ul>`)}
  `;

  // Keywords tab
  const kwMatch = r.keywords.jd_match_percent !== null
    ? `<div class="analysis-card" style="margin-bottom:14px">
        <div class="ac-header"><span class="ac-icon">🎯</span><span class="ac-title">JD Keyword Match</span><span class="ac-badge ${r.keywords.jd_match_percent>=70?'badge-good':r.keywords.jd_match_percent>=45?'badge-warn':'badge-bad'}">${r.keywords.jd_match_percent}%</span></div>
        <div class="ac-body">Your resume matches ${r.keywords.jd_match_percent}% of the job description keywords. Aim for 70%+ to pass ATS filters reliably.</div>
      </div>` : '';

  document.getElementById('keywordsContent').innerHTML = `
    ${kwMatch}
    ${card('✅', 'Keywords Found in Your Resume', 'good', `<div class="keyword-grid">${r.keywords.found.map(k=>`<span class="kw-chip kw-found">✓ ${k}</span>`).join('')}</div>`)}
    ${card('❌', 'Missing Keywords to Add', 'bad', `<div class="keyword-grid">${r.keywords.missing.map(k=>`<span class="kw-chip kw-missing">+ ${k}</span>`).join('')}</div>
    <p style="margin-top:12px;font-size:0.78rem;color:var(--text-muted)">Add these naturally in your experience bullets, skills, or project descriptions.</p>`)}
  `;

  // Sections tab
  document.getElementById('sectionsContent').innerHTML = r.sections.map(sec => {
    const rw = sec.rewrite_example ? `
      <div class="rewrite-block">
        <div class="rw-before"><div class="rw-label">❌ Before</div>${sec.rewrite_example.before}</div>
        <div class="rw-after"><div class="rw-label">✅ After</div>${sec.rewrite_example.after}</div>
      </div>` : '';
    return card(
      sec.status === 'good' ? '✅' : sec.status === 'warn' ? '⚠️' : '❌',
      `${sec.name} — ${sec.score}/100`,
      sec.status === 'good' ? 'good' : sec.status === 'warn' ? 'warn' : 'bad',
      `<p>${sec.feedback}</p>${rw}`
    );
  }).join('');

  // Interview tab
  const iqs = r.interview.likely_questions.map(q => `
    <div class="iq-card">
      <div class="iq-q">❓ ${q.q}</div>
      <div class="iq-a">💡 ${q.hint}</div>
    </div>
  `).join('');

  document.getElementById('interviewContent').innerHTML = `
    <div class="analysis-card" style="margin-bottom:14px">
      <div class="ac-header"><span class="ac-icon">🎤</span><span class="ac-title">Likely Interview Questions</span></div>
      <div class="ac-body">${iqs}</div>
    </div>
    ${card('🚩', 'Watch Out — Potential Red Flags', 'bad', `<ul>${r.interview.red_flags.map(s=>`<li>${s}</li>`).join('')}</ul>`)}
    ${card('🌟', 'Talk Up These Highlights', 'good', `<ul>${r.interview.talk_up.map(s=>`<li>${s}</li>`).join('')}</ul>`)}
  `;
}

// ---- Card builder helper ----
function card(icon, title, status, body) {
  const badgeClass = status === 'good' ? 'badge-good' : status === 'warn' ? 'badge-warn' : 'badge-bad';
  const badgeText = status === 'good' ? 'GOOD' : status === 'warn' ? 'NEEDS WORK' : 'IMPROVE';
  return `
    <div class="analysis-card">
      <div class="ac-header">
        <span class="ac-icon">${icon}</span>
        <span class="ac-title">${title}</span>
        <span class="ac-badge ${badgeClass}">${badgeText}</span>
      </div>
      <div class="ac-body">${body}</div>
    </div>`;
}

// ---- Download report ----
function downloadReport() {
  if (!lastReport) return;
  const role = document.getElementById('jobRole').value;
  const content = `
AI RESUME ANALYSIS REPORT
Generated by ResumeAI Pro — Powered by Claude AI
Target Role: ${role}
Date: ${new Date().toLocaleDateString()}

ATS SCORE: ${lastReport.ats_score}/100
Grade: ${getGrade(lastReport.ats_score).grade}
${getGrade(lastReport.ats_score).verdict}

DIMENSION SCORES
Keywords:     ${lastReport.dimensions.keywords}/100
Impact:       ${lastReport.dimensions.impact}/100
Readability:  ${lastReport.dimensions.readability}/100
Completeness: ${lastReport.dimensions.completeness}/100

STRENGTHS
${lastReport.overview.strengths.map((s,i)=>`${i+1}. ${s}`).join('\n')}

CRITICAL ISSUES
${lastReport.overview.critical_issues.map((s,i)=>`${i+1}. ${s}`).join('\n')}

QUICK WINS
${lastReport.overview.quick_wins.map((s,i)=>`${i+1}. ${s}`).join('\n')}

KEYWORDS FOUND
${lastReport.keywords.found.join(', ')}

MISSING KEYWORDS
${lastReport.keywords.missing.join(', ')}

SECTION FEEDBACK
${lastReport.sections.map(s=>`
[${s.name}] — ${s.score}/100
${s.feedback}
${s.rewrite_example?`Before: ${s.rewrite_example.before}\nAfter:  ${s.rewrite_example.after}`:''}`).join('\n')}

INTERVIEW PREP
Likely Questions:
${lastReport.interview.likely_questions.map((q,i)=>`Q${i+1}: ${q.q}\n    Hint: ${q.hint}`).join('\n')}

Red Flags:
${lastReport.interview.red_flags.map((s,i)=>`${i+1}. ${s}`).join('\n')}

Highlight These:
${lastReport.interview.talk_up.map((s,i)=>`${i+1}. ${s}`).join('\n')}

---
Built by Fayaz · VIT-AP University
  `.trim();

  const blob = new Blob([content], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Resume_Analysis_${role.replace(/\s+/g,'_')}.txt`;
  a.click();
}
