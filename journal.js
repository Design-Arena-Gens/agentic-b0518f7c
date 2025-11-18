// Journal Entry Logic

const firmId = checkAuth();

function showJournalEntryModal() {
    showManualEntry();
}

function showManualEntry() {
    document.getElementById('manualEntryModal').style.display = 'block';
    document.getElementById('entryDate').valueAsDate = new Date();
}

function showAIEntry() {
    document.getElementById('aiEntryModal').style.display = 'block';
    document.getElementById('aiEntryDate').valueAsDate = new Date();
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

function addJournalLine() {
    const container = document.getElementById('journalLines');
    const newLine = document.createElement('div');
    newLine.className = 'journal-line';
    newLine.innerHTML = `
        <select class="account-select" required>
            <option value="">Select Account</option>
            <option value="cash">Cash</option>
            <option value="bank">Bank</option>
            <option value="sales">Sales</option>
            <option value="purchases">Purchases</option>
            <option value="expenses">Expenses</option>
            <option value="debtors">Debtors</option>
            <option value="creditors">Creditors</option>
            <option value="capital">Capital</option>
            <option value="drawings">Drawings</option>
            <option value="stock">Stock</option>
        </select>
        <input type="number" placeholder="Debit" step="0.01" class="debit-input" />
        <input type="number" placeholder="Credit" step="0.01" class="credit-input" />
    `;
    container.appendChild(newLine);

    // Add event listeners to update totals
    newLine.querySelectorAll('input').forEach(input => {
        input.addEventListener('input', updateTotals);
    });
}

function updateTotals() {
    let totalDebit = 0;
    let totalCredit = 0;

    document.querySelectorAll('.debit-input').forEach(input => {
        totalDebit += parseFloat(input.value || 0);
    });

    document.querySelectorAll('.credit-input').forEach(input => {
        totalCredit += parseFloat(input.value || 0);
    });

    document.getElementById('totalDebit').textContent = `₹${totalDebit.toFixed(2)}`;
    document.getElementById('totalCredit').textContent = `₹${totalCredit.toFixed(2)}`;
}

// Add event listeners for initial inputs
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.debit-input, .credit-input').forEach(input => {
        input.addEventListener('input', updateTotals);
    });
});

document.getElementById('manualEntryForm').addEventListener('submit', function(e) {
    e.preventDefault();

    const totalDebit = parseFloat(document.getElementById('totalDebit').textContent.replace('₹', ''));
    const totalCredit = parseFloat(document.getElementById('totalCredit').textContent.replace('₹', ''));

    if (Math.abs(totalDebit - totalCredit) > 0.01) {
        alert('Total Debit must equal Total Credit!');
        return;
    }

    const lines = [];
    document.querySelectorAll('.journal-line').forEach(line => {
        const account = line.querySelector('.account-select').value;
        const debit = line.querySelector('.debit-input').value;
        const credit = line.querySelector('.credit-input').value;

        if (account && (debit || credit)) {
            lines.push({ account, debit: parseFloat(debit || 0), credit: parseFloat(credit || 0) });
        }
    });

    const entry = {
        id: Date.now(),
        date: document.getElementById('entryDate').value,
        voucherNo: document.getElementById('voucherNo').value,
        narration: document.getElementById('narration').value,
        lines: lines
    };

    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));
    firmData.journal.push(entry);
    localStorage.setItem(firmDataKey, JSON.stringify(firmData));

    alert('Journal entry saved successfully!');
    closeModal('manualEntryModal');
    loadJournalEntries();
    this.reset();
});

// AI-powered entry generation
function generateJournalEntry() {
    const description = document.getElementById('transactionDescription').value;
    const amount = parseFloat(document.getElementById('aiAmount').value);
    const language = document.getElementById('language').value;

    if (!description || !amount) {
        alert('Please enter transaction description and amount');
        return;
    }

    // Simple AI logic to parse transaction
    const descLower = description.toLowerCase();
    let entry = { lines: [] };

    // Sales detection
    if (descLower.includes('sold') || descLower.includes('sale') || descLower.includes('बेचा') || descLower.includes('becha')) {
        entry.lines = [
            { account: 'cash', debit: amount, credit: 0 },
            { account: 'sales', debit: 0, credit: amount }
        ];
        entry.narration = `Goods sold as per description`;
    }
    // Purchase detection
    else if (descLower.includes('purchase') || descLower.includes('bought') || descLower.includes('खरीदा') || descLower.includes('kharida')) {
        entry.lines = [
            { account: 'purchases', debit: amount, credit: 0 },
            { account: 'cash', debit: 0, credit: amount }
        ];
        entry.narration = `Goods purchased as per description`;
    }
    // Expense detection
    else if (descLower.includes('expense') || descLower.includes('paid') || descLower.includes('खर्च') || descLower.includes('kharcha')) {
        entry.lines = [
            { account: 'expenses', debit: amount, credit: 0 },
            { account: 'cash', debit: 0, credit: amount }
        ];
        entry.narration = `Expense incurred as per description`;
    }
    // Default
    else {
        entry.lines = [
            { account: 'expenses', debit: amount, credit: 0 },
            { account: 'cash', debit: 0, credit: amount }
        ];
        entry.narration = description;
    }

    // Display generated entry
    const preview = document.getElementById('entryPreview');
    preview.innerHTML = `
        <table class="report-table">
            <thead>
                <tr>
                    <th>Account</th>
                    <th>Debit (₹)</th>
                    <th>Credit (₹)</th>
                </tr>
            </thead>
            <tbody>
                ${entry.lines.map(line => `
                    <tr>
                        <td>${line.account.charAt(0).toUpperCase() + line.account.slice(1)}</td>
                        <td>${line.debit.toFixed(2)}</td>
                        <td>${line.credit.toFixed(2)}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        <p><strong>Narration:</strong> ${entry.narration}</p>
    `;

    document.getElementById('generatedEntry').style.display = 'block';

    // Store generated entry for submission
    window.generatedEntry = entry;
}

document.getElementById('aiEntryForm').addEventListener('submit', function(e) {
    e.preventDefault();

    if (!window.generatedEntry) {
        alert('Please generate entry first');
        return;
    }

    const entry = {
        id: Date.now(),
        date: document.getElementById('aiEntryDate').value,
        voucherNo: 'AUTO' + Date.now(),
        narration: window.generatedEntry.narration,
        lines: window.generatedEntry.lines
    };

    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));
    firmData.journal.push(entry);
    localStorage.setItem(firmDataKey, JSON.stringify(firmData));

    alert('Journal entry saved successfully!');
    closeModal('aiEntryModal');
    loadJournalEntries();
    this.reset();
    document.getElementById('generatedEntry').style.display = 'none';
});

function loadJournalEntries() {
    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));
    const tbody = document.getElementById('journalEntries');

    if (!firmData.journal || firmData.journal.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="no-data">No journal entries yet</td></tr>';
        return;
    }

    const rows = [];
    firmData.journal.forEach(entry => {
        entry.lines.forEach((line, index) => {
            rows.push(`
                <tr>
                    ${index === 0 ? `<td rowspan="${entry.lines.length}">${new Date(entry.date).toLocaleDateString()}</td>` : ''}
                    ${index === 0 ? `<td rowspan="${entry.lines.length}">${entry.voucherNo}</td>` : ''}
                    <td>${line.account.charAt(0).toUpperCase() + line.account.slice(1)}</td>
                    <td>${line.debit > 0 ? '₹' + line.debit.toFixed(2) : '-'}</td>
                    <td>${line.credit > 0 ? '₹' + line.credit.toFixed(2) : '-'}</td>
                    ${index === 0 ? `<td rowspan="${entry.lines.length}">${entry.narration || '-'}</td>` : ''}
                </tr>
            `);
        });
    });

    tbody.innerHTML = rows.join('');
}

function filterEntries() {
    // Implement filter logic
    loadJournalEntries();
}

// Load entries on page load
loadJournalEntries();
