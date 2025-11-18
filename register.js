// Registration Logic

document.getElementById('registrationForm').addEventListener('submit', function(e) {
    e.preventDefault();

    // Get form values
    const firmData = {
        firmName: document.getElementById('firmName').value,
        firmAddress: document.getElementById('firmAddress').value,
        firmPhone: document.getElementById('firmPhone').value,
        firmEmail: document.getElementById('firmEmail').value,
        panNumber: document.getElementById('panNumber').value,
        tanNumber: document.getElementById('tanNumber').value,
        cinNumber: document.getElementById('cinNumber').value,
        gstNumber: document.getElementById('gstNumber').value,
        gstType: document.getElementById('gstType').value,
        bankName: document.getElementById('bankName').value,
        accountNumber: document.getElementById('accountNumber').value,
        ifscCode: document.getElementById('ifscCode').value,
        branchName: document.getElementById('branchName').value,
        pin: document.getElementById('pin').value,
        confirmPin: document.getElementById('confirmPinReg').value,
        security: {
            question1: document.getElementById('securityQ1').value,
            answer1: document.getElementById('answer1').value,
            question2: document.getElementById('securityQ2').value,
            answer2: document.getElementById('answer2').value,
            question3: document.getElementById('securityQ3').value,
            answer3: document.getElementById('answer3').value
        }
    };

    // Validation
    if (firmData.pin.length !== 4 || !/^\d+$/.test(firmData.pin)) {
        alert('PIN must be 4 digits');
        return;
    }

    if (firmData.pin !== firmData.confirmPin) {
        alert('PINs do not match');
        return;
    }

    // Generate unique Firm ID
    const firmId = 'FIRM' + Date.now().toString().slice(-8);

    // Get existing firms
    const firms = JSON.parse(localStorage.getItem('firms') || '{}');

    // Remove confirmPin before saving
    delete firmData.confirmPin;

    // Save firm data
    firms[firmId] = firmData;
    localStorage.setItem('firms', JSON.stringify(firms));

    // Initialize firm data structures
    const firmDataKey = `firmData_${firmId}`;
    localStorage.setItem(firmDataKey, JSON.stringify({
        journal: [],
        inventory: [],
        invoices: [],
        transactions: []
    }));

    alert(`Registration successful! Your Firm ID is: ${firmId}\n\nPlease save this ID for future login.`);
    window.location.href = 'index.html';
});
