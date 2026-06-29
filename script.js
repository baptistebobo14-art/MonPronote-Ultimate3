let currentUser = null;

async function connexion() {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

    const { data } = await window.db.from("users").select("*");

    const user = data.find(
        u => u.username === username && u.password === password
    );

    if (!user) {
        alert("❌ Connexion incorrecte");
        return;
    }

    currentUser = user;

    document.getElementById("login").style.display = "none";
    document.getElementById("app").style.display = "block";

    showPage("accueil");
    refreshAll();
}

function showPage(page){
    document.querySelectorAll(".page").forEach(p=>p.style.display="none");
    document.getElementById(page).style.display="block";
}

function toggleDarkMode(){
    document.body.classList.toggle("dark");
}

function isProf(){
    return currentUser.role === "prof";
}

function secureProfAction(){
    if(!isProf()){
        alert("⛔ Accès réservé au professeur.");
        return false;
    }
    return true;
}

async function addNote(){
    if(!secureProfAction()) return;

    await window.db.from("notes").insert([{
        student: document.getElementById("noteStudent").value,
        title: document.getElementById("noteTitle").value,
        value: document.getElementById("noteValue").value,
        scale: document.getElementById("noteScale").value,
        coef: document.getElementById("noteCoef").value
    }]);

    refreshAll();
}

async function deleteNote(id){
    if(!secureProfAction()) return;

    await window.db.from("notes").delete().eq("id", id);
    refreshAll();
}

async function addReward(){
    if(!secureProfAction()) return;

    await window.db.from("rewards").insert([{
        student: document.getElementById("rewardStudent").value,
        text: document.getElementById("rewardText").value
    }]);

    refreshAll();
}

async function addHomework(){
    if(!secureProfAction()) return;

    await window.db.from("homework").insert([{
        text: document.getElementById("homeworkText").value,
        date: document.getElementById("homeworkDate").value,
        done: false
    }]);

    refreshAll();
}

async function finishHomework(id){
    await window.db.from("homework")
        .update({ done: true })
        .eq("id", id);

    refreshAll();
}

async function addCompetence(){
    if(!secureProfAction()) return;

    await window.db.from("competences").insert([{
        student: document.getElementById("competenceStudent").value,
        name: document.getElementById("competenceName").value,
        level: document.getElementById("competenceLevel").value
    }]);

    refreshAll();
}

async function refreshAll(){
    const notes = (await window.db.from("notes").select("*")).data || [];
    const rewards = (await window.db.from("rewards").select("*")).data || [];
    const schedule = (await window.db.from("schedule").select("*")).data || [];
    const schoollife = (await window.db.from("schoollife").select("*")).data || [];
    const homework = (await window.db.from("homework").select("*")).data || [];
    const competences = (await window.db.from("competences").select("*")).data || [];

    const visibleNotes = isProf()
        ? notes
        : notes.filter(n => n.student === currentUser.username);

    const visibleRewards = isProf()
        ? rewards
        : rewards.filter(r => r.student === currentUser.username);

    const visibleSchoollife = isProf()
        ? schoollife
        : schoollife.filter(s => s.student === currentUser.username);

    const visibleCompetences = isProf()
        ? competences
        : competences.filter(c => c.student === currentUser.username);

    document.getElementById("accueil").innerHTML = `
        <h1>🏠 Tableau de bord complet</h1>
        <div class="dashboard">
            <div class="card">📝 Notes : ${visibleNotes.length}</div>
            <div class="card">📚 Devoirs : ${homework.length}</div>
            <div class="card">⚠️ Vie scolaire : ${visibleSchoollife.length}</div>
            <div class="card">🏆 Récompenses : ${visibleRewards.length}</div>
            <div class="card">🎯 Compétences : ${visibleCompetences.length}</div>
        </div>
    `;

    let notesByStudent = {};
    visibleNotes.forEach(n=>{
        if(!notesByStudent[n.student]) notesByStudent[n.student] = [];
        notesByStudent[n.student].push(n);
    });

    document.getElementById("notesList").innerHTML =
        `<div class="note-grid">` +
        Object.keys(notesByStudent).map(student=>`
            <div class="card">
                <h3>${student}</h3>
                ${notesByStudent[student].map(n=>`
                    📘 ${n.title}<br>
                    📝 ${n.value}/${n.scale}<br>
                    ⚖️ Coef ${n.coef}
                    ${isProf()?`<button onclick="deleteNote(${n.id})">🗑️</button>`:""}
                    <br><br>
                `).join("")}
            </div>
        `).join("") +
        `</div>`;

    document.getElementById("averageList").innerHTML =
        `<div class="note-grid">` +
        Object.keys(notesByStudent).map(student=>{
            let totalCoef = notesByStudent[student].reduce((sum,n)=>sum+Number(n.coef),0);
            let total = notesByStudent[student].reduce((sum,n)=>sum+(Number(n.value)*Number(n.coef)),0);
            let avg = (total / totalCoef).toFixed(2);

            return `
                <div class="card">
                    <h3>${student}</h3>
                    📊 ${avg}/20
                </div>
            `;
        }).join("") +
        `</div>`;

    let rewardsByStudent = {};
    visibleRewards.forEach(r=>{
        if(!rewardsByStudent[r.student]) rewardsByStudent[r.student] = [];
        rewardsByStudent[r.student].push(r);
    });

    document.getElementById("rewardsList").innerHTML =
        `<div class="reward-grid">` +
        Object.keys(rewardsByStudent).map(student=>`
            <div class="card">
                <h3>${student}</h3>
                ${rewardsByStudent[student].map(r=>`
                    🏆 ${r.text}<br><br>
                `).join("")}
            </div>
        `).join("") +
        `</div>`;

    document.getElementById("competencesList").innerHTML =
        visibleCompetences.map(c=>`
            <div class="card">
                👤 ${c.student}<br>
                📘 ${c.name}<br>
                ${
                    c.level === "insuffisant" ? "🔴 Insuffisant" :
                    c.level === "fragile" ? "🟠 Fragile" :
                    c.level === "satisfaisant" ? "🟢 Satisfaisant" :
                    "🟢➕ Très satisfaisant"
                }
            </div>
        `).join("");

    const today = new Date().toISOString().split("T")[0];

    const activeHomework = homework.filter(h => h.date >= today && !h.done);

    document.getElementById("homeworkList").innerHTML =
        activeHomework.map(h=>`
            <div class="card">
                📚 ${h.text}<br>
                📅 ${h.date}<br>
                <button onclick="finishHomework(${h.id})">✅ Fait</button>
            </div>
        `).join("");
}