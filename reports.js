// Reports Logic

const firmId = checkAuth();
const firm = getCurrentFirm();

function updateReportForm() {
    const reportType = document.getElementById('reportType').value;
    const accountFilter = document.getElementById('accountFilter');

    if (reportType === 'ledger') {
        accountFilter.style.display = 'block';
    } else {
        accountFilter.style.display = 'none';
    }
}

function generateReport() {
    const reportType = document.getElementById('reportType').value;

    if (!reportType) {
        alert('Please select a report type');
        return;
    }

    const fromDate = document.getElementById('reportFromDate').value;
    const toDate = document.getElementById('reportToDate').value;

    switch (reportType) {
        case 'trial-balance':
            generateTrialBalance(fromDate, toDate);
            break;
        case 'profit-loss':
            generateProfitLoss(fromDate, toDate);
            break;
        case 'balance-sheet':
            generateBalanceSheet(toDate);
            break;
        case 'cash-flow':
            generateCashFlow(fromDate, toDate);
            break;
        case 'ledger':
            generateLedger(fromDate, toDate);
            break;
        case 'day-book':
            generateDayBook(fromDate, toDate);
            break;
        case 'sales-register':
            generateSalesRegister(fromDate, toDate);
            break;
        case 'purchase-register':
            generatePurchaseRegister(fromDate, toDate);
            break;
        case 'gst-report':
            generateGSTReport(fromDate, toDate);
            break;
        case 'stock-summary':
            generateStockSummary();
            break;
        default:
            alert('Report type not implemented');
    }
}

function generateTrialBalance(fromDate, toDate) {
    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));

    const accounts = {};

    // Process journal entries
    firmData.journal.forEach(entry => {
        entry.lines.forEach(line => {
            if (!accounts[line.account]) {
                accounts[line.account] = { debit: 0, credit: 0 };
            }
            accounts[line.account].debit += parseFloat(line.debit || 0);
            accounts[line.account].credit += parseFloat(line.credit || 0);
        });
    });

    // Process invoices
    firmData.invoices.forEach(invoice => {
        if (invoice.type === 'sales') {
            if (!accounts['sales']) accounts['sales'] = { debit: 0, credit: 0 };
            if (!accounts['debtors']) accounts['debtors'] = { debit: 0, credit: 0 };
            accounts['sales'].credit += invoice.subtotal;
            accounts['debtors'].debit += invoice.total;
        } else if (invoice.type === 'purchase') {
            if (!accounts['purchases']) accounts['purchases'] = { debit: 0, credit: 0 };
            if (!accounts['creditors']) accounts['creditors'] = { debit: 0, credit: 0 };
            accounts['purchases'].debit += invoice.subtotal;
            accounts['creditors'].credit += invoice.total;
        }
    });

    const template = document.getElementById('trialBalanceTemplate').cloneNode(true);
    template.style.display = 'block';
    template.querySelector('#firmNameReport').textContent = firm.firmName;
    template.querySelector('#reportPeriod').textContent = `${fromDate || 'Start'} to ${toDate || 'Today'}`;

    const tbody = template.querySelector('#trialBalanceData');
    let totalDebit = 0;
    let totalCredit = 0;

    tbody.innerHTML = Object.keys(accounts).map(account => {
        const acc = accounts[account];
        totalDebit += acc.debit;
        totalCredit += acc.credit;

        return `
            <tr>
                <td>${account.charAt(0).toUpperCase() + account.slice(1)}</td>
                <td>₹${acc.debit.toFixed(2)}</td>
                <td>₹${acc.credit.toFixed(2)}</td>
            </tr>
        `;
    }).join('');

    template.querySelector('#totalDebitTB').textContent = `₹${totalDebit.toFixed(2)}`;
    template.querySelector('#totalCreditTB').textContent = `₹${totalCredit.toFixed(2)}`;

    document.getElementById('reportContent').innerHTML = template.innerHTML;
}

function generateProfitLoss(fromDate, toDate) {
    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));

    let salesRevenue = 0;
    let otherIncome = 0;
    let cogs = 0;
    let opExpenses = 0;
    let financeCharges = 0;

    // Calculate from invoices
    firmData.invoices.forEach(invoice => {
        if (invoice.type === 'sales') {
            salesRevenue += invoice.subtotal;
        } else if (invoice.type === 'purchase') {
            cogs += invoice.subtotal;
        }
    });

    // Calculate from journal
    firmData.journal.forEach(entry => {
        entry.lines.forEach(line => {
            if (line.account === 'expenses') {
                opExpenses += parseFloat(line.debit || 0);
            }
        });
    });

    const totalRevenue = salesRevenue + otherIncome;
    const totalExpenses = cogs + opExpenses + financeCharges;
    const netProfitLoss = totalRevenue - totalExpenses;

    const template = document.getElementById('profitLossTemplate').cloneNode(true);
    template.style.display = 'block';
    template.querySelector('#firmNamePL').textContent = firm.firmName;
    template.querySelector('#periodPL').textContent = `${fromDate || 'Start'} to ${toDate || 'Today'}`;

    template.querySelector('#salesRevenue').textContent = `₹${salesRevenue.toFixed(2)}`;
    template.querySelector('#otherIncome').textContent = `₹${otherIncome.toFixed(2)}`;
    template.querySelector('#totalRevenuePL').textContent = `₹${totalRevenue.toFixed(2)}`;

    template.querySelector('#cogs').textContent = `₹${cogs.toFixed(2)}`;
    template.querySelector('#opExpenses').textContent = `₹${opExpenses.toFixed(2)}`;
    template.querySelector('#financeCharges').textContent = `₹${financeCharges.toFixed(2)}`;
    template.querySelector('#totalExpensesPL').textContent = `₹${totalExpenses.toFixed(2)}`;

    template.querySelector('#netProfitLoss').textContent = `₹${netProfitLoss.toFixed(2)}`;

    document.getElementById('reportContent').innerHTML = template.innerHTML;
}

function generateBalanceSheet(asOnDate) {
    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));

    // Calculate assets and liabilities
    let capital = 100000; // Starting capital
    let reserves = 0;
    let ltLoans = 0;
    let currentLiab = 0;

    let fixedAssets = 0;
    let currentAssets = 0;
    let stock = 0;
    let cashBank = 0;

    // Calculate from journal
    firmData.journal.forEach(entry => {
        entry.lines.forEach(line => {
            if (line.account === 'capital') {
                capital += parseFloat(line.credit || 0) - parseFloat(line.debit || 0);
            } else if (line.account === 'cash' || line.account === 'bank') {
                cashBank += parseFloat(line.debit || 0) - parseFloat(line.credit || 0);
            } else if (line.account === 'stock') {
                stock += parseFloat(line.debit || 0) - parseFloat(line.credit || 0);
            } else if (line.account === 'creditors') {
                currentLiab += parseFloat(line.credit || 0) - parseFloat(line.debit || 0);
            } else if (line.account === 'debtors') {
                currentAssets += parseFloat(line.debit || 0) - parseFloat(line.credit || 0);
            }
        });
    });

    // Calculate stock from inventory
    firmData.inventory.forEach(item => {
        stock += item.purchaseCost * item.quantity;
    });

    const totalLiab = capital + reserves + ltLoans + currentLiab;
    const totalAssets = fixedAssets + currentAssets + stock + cashBank;

    const template = document.getElementById('balanceSheetTemplate').cloneNode(true);
    template.style.display = 'block';
    template.querySelector('#firmNameBS').textContent = firm.firmName;
    template.querySelector('#dateBS').textContent = asOnDate || new Date().toLocaleDateString();

    template.querySelector('#capital').textContent = `₹${capital.toFixed(2)}`;
    template.querySelector('#reserves').textContent = `₹${reserves.toFixed(2)}`;
    template.querySelector('#ltLoans').textContent = `₹${ltLoans.toFixed(2)}`;
    template.querySelector('#currentLiab').textContent = `₹${currentLiab.toFixed(2)}`;
    template.querySelector('#totalLiab').textContent = `₹${totalLiab.toFixed(2)}`;

    template.querySelector('#fixedAssets').textContent = `₹${fixedAssets.toFixed(2)}`;
    template.querySelector('#currentAssets').textContent = `₹${currentAssets.toFixed(2)}`;
    template.querySelector('#stock').textContent = `₹${stock.toFixed(2)}`;
    template.querySelector('#cashBank').textContent = `₹${cashBank.toFixed(2)}`;
    template.querySelector('#totalAssets').textContent = `₹${totalAssets.toFixed(2)}`;

    document.getElementById('reportContent').innerHTML = template.innerHTML;
}

function generateCashFlow(fromDate, toDate) {
    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));

    let cashFromOps = 0;
    let assetPurchase = 0;
    let loansChange = 0;

    // Simple cash flow calculation
    firmData.journal.forEach(entry => {
        entry.lines.forEach(line => {
            if (line.account === 'cash' || line.account === 'bank') {
                cashFromOps += parseFloat(line.debit || 0) - parseFloat(line.credit || 0);
            }
        });
    });

    const netOperating = cashFromOps;
    const netInvesting = -assetPurchase;
    const netFinancing = loansChange;
    const netCashChange = netOperating + netInvesting + netFinancing;

    const template = document.getElementById('cashFlowTemplate').cloneNode(true);
    template.style.display = 'block';
    template.querySelector('#firmNameCF').textContent = firm.firmName;
    template.querySelector('#periodCF').textContent = `${fromDate || 'Start'} to ${toDate || 'Today'}`;

    template.querySelector('#cashFromOps').textContent = `₹${cashFromOps.toFixed(2)}`;
    template.querySelector('#netOperating').textContent = `₹${netOperating.toFixed(2)}`;
    template.querySelector('#assetPurchase').textContent = `₹${assetPurchase.toFixed(2)}`;
    template.querySelector('#netInvesting').textContent = `₹${netInvesting.toFixed(2)}`;
    template.querySelector('#loansChange').textContent = `₹${loansChange.toFixed(2)}`;
    template.querySelector('#netFinancing').textContent = `₹${netFinancing.toFixed(2)}`;
    template.querySelector('#netCashChange').textContent = `₹${netCashChange.toFixed(2)}`;

    document.getElementById('reportContent').innerHTML = template.innerHTML;
}

function generateLedger(fromDate, toDate) {
    alert('Ledger report - Select an account to view detailed transactions');
}

function generateDayBook(fromDate, toDate) {
    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));

    let html = `
        <div class="report-header">
            <h2>${firm.firmName}</h2>
            <h3>Day Book</h3>
            <p>Period: ${fromDate || 'Start'} to ${toDate || 'Today'}</p>
        </div>
        <table class="report-table">
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Voucher No.</th>
                    <th>Particulars</th>
                    <th>Debit (₹)</th>
                    <th>Credit (₹)</th>
                </tr>
            </thead>
            <tbody>
    `;

    firmData.journal.forEach(entry => {
        entry.lines.forEach(line => {
            html += `
                <tr>
                    <td>${new Date(entry.date).toLocaleDateString()}</td>
                    <td>${entry.voucherNo}</td>
                    <td>${line.account.charAt(0).toUpperCase() + line.account.slice(1)} - ${entry.narration || ''}</td>
                    <td>${line.debit > 0 ? '₹' + line.debit.toFixed(2) : '-'}</td>
                    <td>${line.credit > 0 ? '₹' + line.credit.toFixed(2) : '-'}</td>
                </tr>
            `;
        });
    });

    html += `
            </tbody>
        </table>
    `;

    document.getElementById('reportContent').innerHTML = html;
}

function generateSalesRegister(fromDate, toDate) {
    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));

    const salesInvoices = firmData.invoices.filter(inv => inv.type === 'sales');

    let html = `
        <div class="report-header">
            <h2>${firm.firmName}</h2>
            <h3>Sales Register</h3>
            <p>Period: ${fromDate || 'Start'} to ${toDate || 'Today'}</p>
        </div>
        <table class="report-table">
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Invoice No.</th>
                    <th>Customer</th>
                    <th>Taxable Value</th>
                    <th>GST</th>
                    <th>Total</th>
                </tr>
            </thead>
            <tbody>
    `;

    let totalTaxable = 0;
    let totalGST = 0;
    let totalAmount = 0;

    salesInvoices.forEach(inv => {
        totalTaxable += inv.subtotal;
        totalGST += inv.gstAmount;
        totalAmount += inv.total;

        html += `
            <tr>
                <td>${new Date(inv.date).toLocaleDateString()}</td>
                <td>${inv.invoiceNumber}</td>
                <td>${inv.customerName}</td>
                <td>₹${inv.subtotal.toFixed(2)}</td>
                <td>₹${inv.gstAmount.toFixed(2)}</td>
                <td>₹${inv.total.toFixed(2)}</td>
            </tr>
        `;
    });

    html += `
                <tr class="total-row">
                    <td colspan="3"><strong>Total</strong></td>
                    <td><strong>₹${totalTaxable.toFixed(2)}</strong></td>
                    <td><strong>₹${totalGST.toFixed(2)}</strong></td>
                    <td><strong>₹${totalAmount.toFixed(2)}</strong></td>
                </tr>
            </tbody>
        </table>
    `;

    document.getElementById('reportContent').innerHTML = html;
}

function generatePurchaseRegister(fromDate, toDate) {
    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));

    const purchaseInvoices = firmData.invoices.filter(inv => inv.type === 'purchase');

    let html = `
        <div class="report-header">
            <h2>${firm.firmName}</h2>
            <h3>Purchase Register</h3>
            <p>Period: ${fromDate || 'Start'} to ${toDate || 'Today'}</p>
        </div>
        <table class="report-table">
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Invoice No.</th>
                    <th>Vendor</th>
                    <th>Taxable Value</th>
                    <th>GST</th>
                    <th>Total</th>
                </tr>
            </thead>
            <tbody>
    `;

    let totalTaxable = 0;
    let totalGST = 0;
    let totalAmount = 0;

    purchaseInvoices.forEach(inv => {
        totalTaxable += inv.subtotal;
        totalGST += inv.gstAmount;
        totalAmount += inv.total;

        html += `
            <tr>
                <td>${new Date(inv.date).toLocaleDateString()}</td>
                <td>${inv.invoiceNumber}</td>
                <td>${inv.customerName}</td>
                <td>₹${inv.subtotal.toFixed(2)}</td>
                <td>₹${inv.gstAmount.toFixed(2)}</td>
                <td>₹${inv.total.toFixed(2)}</td>
            </tr>
        `;
    });

    html += `
                <tr class="total-row">
                    <td colspan="3"><strong>Total</strong></td>
                    <td><strong>₹${totalTaxable.toFixed(2)}</strong></td>
                    <td><strong>₹${totalGST.toFixed(2)}</strong></td>
                    <td><strong>₹${totalAmount.toFixed(2)}</strong></td>
                </tr>
            </tbody>
        </table>
    `;

    document.getElementById('reportContent').innerHTML = html;
}

function generateGSTReport(fromDate, toDate) {
    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));

    let outputGST = 0;
    let inputGST = 0;

    firmData.invoices.forEach(inv => {
        if (inv.type === 'sales') {
            outputGST += inv.gstAmount;
        } else if (inv.type === 'purchase') {
            inputGST += inv.gstAmount;
        }
    });

    const netGST = outputGST - inputGST;

    let html = `
        <div class="report-header">
            <h2>${firm.firmName}</h2>
            <h3>GST Report</h3>
            <p>GSTIN: ${firm.gstNumber}</p>
            <p>Period: ${fromDate || 'Start'} to ${toDate || 'Today'}</p>
        </div>
        <table class="report-table">
            <tbody>
                <tr><td><strong>Output GST (Sales)</strong></td><td>₹${outputGST.toFixed(2)}</td></tr>
                <tr><td><strong>Input GST (Purchases)</strong></td><td>₹${inputGST.toFixed(2)}</td></tr>
                <tr class="highlight-row"><td><strong>Net GST Payable</strong></td><td><strong>₹${netGST.toFixed(2)}</strong></td></tr>
            </tbody>
        </table>
    `;

    document.getElementById('reportContent').innerHTML = html;
}

function generateStockSummary() {
    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));

    let html = `
        <div class="report-header">
            <h2>${firm.firmName}</h2>
            <h3>Stock Summary</h3>
            <p>As on: ${new Date().toLocaleDateString()}</p>
        </div>
        <table class="report-table">
            <thead>
                <tr>
                    <th>Item Name</th>
                    <th>Quantity</th>
                    <th>Purchase Cost</th>
                    <th>Sales Price</th>
                    <th>Stock Value</th>
                </tr>
            </thead>
            <tbody>
    `;

    let totalValue = 0;

    firmData.inventory.forEach(item => {
        const stockValue = item.purchaseCost * item.quantity;
        totalValue += stockValue;

        html += `
            <tr>
                <td>${item.itemName}</td>
                <td>${item.quantity} ${item.unit || 'pcs'}</td>
                <td>₹${item.purchaseCost.toFixed(2)}</td>
                <td>₹${item.salesPrice.toFixed(2)}</td>
                <td>₹${stockValue.toFixed(2)}</td>
            </tr>
        `;
    });

    html += `
                <tr class="total-row">
                    <td colspan="4"><strong>Total Stock Value</strong></td>
                    <td><strong>₹${totalValue.toFixed(2)}</strong></td>
                </tr>
            </tbody>
        </table>
    `;

    document.getElementById('reportContent').innerHTML = html;
}

function exportReport() {
    alert('Excel export functionality would be implemented with a library like SheetJS');
}

function downloadPDF() {
    alert('PDF download functionality would be implemented with a library like jsPDF');
}
