// Dashboard Logic

const firmId = checkAuth();
const firm = getCurrentFirm();

// Display firm info
if (firm) {
    document.getElementById('firmInfo').textContent = firm.firmName;
}

// Get firm data
function getFirmData() {
    const firmDataKey = `firmData_${firmId}`;
    return JSON.parse(localStorage.getItem(firmDataKey) || '{"journal":[],"inventory":[],"invoices":[],"transactions":[]}');
}

// Calculate and display statistics
function calculateStats() {
    const data = getFirmData();

    let totalSales = 0;
    let totalRevenue = 0;
    let totalExpenses = 0;
    let totalPurchases = 0;
    let taxDue = 0;
    let inventoryCost = 0;

    // Calculate from invoices
    data.invoices.forEach(invoice => {
        if (invoice.type === 'sales') {
            totalSales += parseFloat(invoice.total || 0);
            totalRevenue += parseFloat(invoice.total || 0);
            taxDue += parseFloat(invoice.gstAmount || 0);
        } else if (invoice.type === 'purchase') {
            totalPurchases += parseFloat(invoice.total || 0);
            totalExpenses += parseFloat(invoice.total || 0);
        }
    });

    // Calculate inventory cost
    data.inventory.forEach(item => {
        inventoryCost += (parseFloat(item.purchaseCost || 0) * parseInt(item.quantity || 0));
    });

    // Calculate from journal entries
    data.journal.forEach(entry => {
        entry.lines.forEach(line => {
            if (line.account === 'expenses') {
                totalExpenses += parseFloat(line.debit || 0);
            }
        });
    });

    const totalCapital = totalRevenue - totalExpenses + inventoryCost;
    const netProfit = totalRevenue - totalExpenses;

    // Update display
    document.getElementById('totalSales').textContent = `₹${totalSales.toFixed(2)}`;
    document.getElementById('totalRevenue').textContent = `₹${totalRevenue.toFixed(2)}`;
    document.getElementById('taxDue').textContent = `₹${taxDue.toFixed(2)}`;
    document.getElementById('totalExpenses').textContent = `₹${totalExpenses.toFixed(2)}`;
    document.getElementById('totalPurchases').textContent = `₹${totalPurchases.toFixed(2)}`;
    document.getElementById('inventoryCost').textContent = `₹${inventoryCost.toFixed(2)}`;
    document.getElementById('totalCapital').textContent = `₹${totalCapital.toFixed(2)}`;
    document.getElementById('netProfit').textContent = `₹${netProfit.toFixed(2)}`;

    return {totalSales, totalRevenue, totalExpenses, totalPurchases, taxDue, inventoryCost};
}

// Display recent transactions
function displayRecentTransactions() {
    const data = getFirmData();
    const tbody = document.getElementById('recentTransactions');

    const allTransactions = [
        ...data.invoices.map(inv => ({
            date: inv.date,
            description: `Invoice ${inv.invoiceNumber} - ${inv.customerName}`,
            type: inv.type,
            amount: inv.total
        })),
        ...data.journal.map(j => ({
            date: j.date,
            description: j.narration || 'Journal Entry',
            type: 'journal',
            amount: j.lines.reduce((sum, l) => sum + parseFloat(l.debit || 0), 0)
        }))
    ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);

    if (allTransactions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="no-data">No transactions yet</td></tr>';
        return;
    }

    tbody.innerHTML = allTransactions.map(t => `
        <tr>
            <td>${new Date(t.date).toLocaleDateString()}</td>
            <td>${t.description}</td>
            <td>${t.type}</td>
            <td>₹${parseFloat(t.amount).toFixed(2)}</td>
        </tr>
    `).join('');
}

// Initialize charts
function initCharts() {
    const stats = calculateStats();

    // Sales Chart
    const salesCtx = document.getElementById('salesChart').getContext('2d');
    new Chart(salesCtx, {
        type: 'line',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            datasets: [{
                label: 'Sales',
                data: [stats.totalSales * 0.6, stats.totalSales * 0.7, stats.totalSales * 0.8, stats.totalSales * 0.85, stats.totalSales * 0.95, stats.totalSales],
                borderColor: '#2563eb',
                tension: 0.4
            }, {
                label: 'Revenue',
                data: [stats.totalRevenue * 0.6, stats.totalRevenue * 0.7, stats.totalRevenue * 0.8, stats.totalRevenue * 0.85, stats.totalRevenue * 0.95, stats.totalRevenue],
                borderColor: '#10b981',
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'top' }
            }
        }
    });

    // Expense Chart
    const expenseCtx = document.getElementById('expenseChart').getContext('2d');
    new Chart(expenseCtx, {
        type: 'doughnut',
        data: {
            labels: ['Operating', 'Purchases', 'Tax', 'Other'],
            datasets: [{
                data: [
                    stats.totalExpenses * 0.4,
                    stats.totalPurchases * 0.3,
                    stats.taxDue,
                    stats.totalExpenses * 0.3
                ],
                backgroundColor: ['#2563eb', '#f59e0b', '#ef4444', '#64748b']
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });

    // Tax Chart
    const taxCtx = document.getElementById('taxChart').getContext('2d');
    new Chart(taxCtx, {
        type: 'bar',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            datasets: [{
                label: 'Tax Due',
                data: [
                    stats.taxDue * 0.5,
                    stats.taxDue * 0.6,
                    stats.taxDue * 0.7,
                    stats.taxDue * 0.8,
                    stats.taxDue * 0.9,
                    stats.taxDue
                ],
                backgroundColor: '#ef4444'
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: false }
            }
        }
    });

    // Inventory Chart
    const inventoryCtx = document.getElementById('inventoryChart').getContext('2d');
    new Chart(inventoryCtx, {
        type: 'line',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            datasets: [{
                label: 'Inventory Value',
                data: [
                    stats.inventoryCost * 0.7,
                    stats.inventoryCost * 0.75,
                    stats.inventoryCost * 0.85,
                    stats.inventoryCost * 0.9,
                    stats.inventoryCost * 0.95,
                    stats.inventoryCost
                ],
                borderColor: '#f59e0b',
                backgroundColor: 'rgba(245, 158, 11, 0.1)',
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: false }
            }
        }
    });
}

// Initialize dashboard
calculateStats();
displayRecentTransactions();
initCharts();
