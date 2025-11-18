// Main Authentication Logic

function showRegister() {
    window.location.href = 'register.html';
}

function showLogin() {
    document.getElementById('loginForm').style.display = 'block';
    document.getElementById('securityQuestionsForm').style.display = 'none';
}

function showSecurityQuestions() {
    const firmId = prompt('Enter your Firm ID:');
    if (!firmId) return;

    const firms = JSON.parse(localStorage.getItem('firms') || '{}');
    const firm = firms[firmId];

    if (!firm) {
        alert('Firm ID not found!');
        return;
    }

    document.getElementById('resetFirmId').value = firmId;
    const questionsDiv = document.getElementById('securityQuestions');
    questionsDiv.innerHTML = `
        <div style="margin: 15px 0;">
            <label>${firm.security.question1}</label>
            <input type="text" id="answer1" placeholder="Answer" />
        </div>
        <div style="margin: 15px 0;">
            <label>${firm.security.question2}</label>
            <input type="text" id="answer2" placeholder="Answer" />
        </div>
        <div style="margin: 15px 0;">
            <label>${firm.security.question3}</label>
            <input type="text" id="answer3" placeholder="Answer" />
        </div>
    `;

    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('securityQuestionsForm').style.display = 'block';
}

function resetPin() {
    const firmId = document.getElementById('resetFirmId').value;
    const answer1 = document.getElementById('answer1').value.toLowerCase();
    const answer2 = document.getElementById('answer2').value.toLowerCase();
    const answer3 = document.getElementById('answer3').value.toLowerCase();
    const newPin = document.getElementById('newPin').value;
    const confirmPin = document.getElementById('confirmPin').value;

    if (!newPin || !confirmPin) {
        alert('Please enter new PIN');
        return;
    }

    if (newPin.length !== 4 || !/^\d+$/.test(newPin)) {
        alert('PIN must be 4 digits');
        return;
    }

    if (newPin !== confirmPin) {
        alert('PINs do not match');
        return;
    }

    const firms = JSON.parse(localStorage.getItem('firms') || '{}');
    const firm = firms[firmId];

    if (answer1 === firm.security.answer1.toLowerCase() &&
        answer2 === firm.security.answer2.toLowerCase() &&
        answer3 === firm.security.answer3.toLowerCase()) {

        firm.pin = newPin;
        firms[firmId] = firm;
        localStorage.setItem('firms', JSON.stringify(firms));

        alert('PIN reset successfully!');
        showLogin();
    } else {
        alert('Incorrect security answers!');
    }
}

function login() {
    const firmId = document.getElementById('loginFirmId').value;
    const pin = document.getElementById('loginPin').value;

    if (!firmId || !pin) {
        alert('Please enter Firm ID and PIN');
        return;
    }

    const firms = JSON.parse(localStorage.getItem('firms') || '{}');
    const firm = firms[firmId];

    if (!firm) {
        alert('Firm not found!');
        return;
    }

    if (firm.pin === pin) {
        localStorage.setItem('currentFirmId', firmId);
        window.location.href = 'dashboard.html';
    } else {
        alert('Incorrect PIN!');
    }
}

function logout() {
    localStorage.removeItem('currentFirmId');
    window.location.href = 'index.html';
}

// Check if user is logged in
function checkAuth() {
    const currentFirmId = localStorage.getItem('currentFirmId');
    if (!currentFirmId && !window.location.pathname.includes('index.html') && !window.location.pathname.includes('register.html') && window.location.pathname !== '/') {
        window.location.href = 'index.html';
    }
    return currentFirmId;
}

function getCurrentFirm() {
    const firmId = localStorage.getItem('currentFirmId');
    const firms = JSON.parse(localStorage.getItem('firms') || '{}');
    return firms[firmId];
}
