// Invoicing Logic

const firmId = checkAuth();

function showCreateInvoiceModal() {
    document.getElementById('createInvoiceModal').style.display = 'block';
    document.getElementById('invoiceDate').valueAsDate = new Date();

    // Set due date to 30 days from now
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 30);
    document.getElementById('dueDate').valueAsDate = dueDate;
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

function addInvoiceItem() {
    const container = document.getElementById('invoiceItems');
    const newItem = document.createElement('div');
    newItem.className = 'invoice-item-row';
    newItem.innerHTML = `
        <input type="text" class="item-name" placeholder="Item Name" />
        <input type="number" class="item-quantity" placeholder="Qty" step="1" onchange="calculateInvoiceTotal()" />
        <input type="number" class="item-price" placeholder="Price" step="0.01" onchange="calculateInvoiceTotal()" />
        <select class="item-gst" onchange="calculateInvoiceTotal()">
            <option value="0">0%</option>
            <option value="5">5%</option>
            <option value="12">12%</option>
            <option value="18">18%</option>
            <option value="28">28%</option>
        </select>
        <input type="text" class="item-hsn" placeholder="HSN" />
        <span class="item-total">₹0.00</span>
        <button type="button" class="btn-remove" onclick="removeInvoiceItem(this)">×</button>
    `;
    container.appendChild(newItem);
}

function removeInvoiceItem(button) {
    button.parentElement.remove();
    calculateInvoiceTotal();
}

function calculateInvoiceTotal() {
    let subtotal = 0;
    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    document.querySelectorAll('.invoice-item-row').forEach(row => {
        const quantity = parseFloat(row.querySelector('.item-quantity').value || 0);
        const price = parseFloat(row.querySelector('.item-price').value || 0);
        const gstRate = parseFloat(row.querySelector('.item-gst').value || 0);

        const itemTotal = quantity * price;
        const gstAmount = (itemTotal * gstRate) / 100;

        row.querySelector('.item-total').textContent = `₹${itemTotal.toFixed(2)}`;

        subtotal += itemTotal;

        // Assuming intra-state (CGST + SGST)
        cgst += gstAmount / 2;
        sgst += gstAmount / 2;
    });

    const total = subtotal + cgst + sgst + igst;

    document.getElementById('invoiceSubtotal').textContent = `₹${subtotal.toFixed(2)}`;
    document.getElementById('invoiceCGST').textContent = `₹${cgst.toFixed(2)}`;
    document.getElementById('invoiceSGST').textContent = `₹${sgst.toFixed(2)}`;
    document.getElementById('invoiceIGST').textContent = `₹${igst.toFixed(2)}`;
    document.getElementById('invoiceTotal').textContent = `₹${total.toFixed(2)}`;
}

document.getElementById('createInvoiceForm').addEventListener('submit', function(e) {
    e.preventDefault();

    const items = [];
    document.querySelectorAll('.invoice-item-row').forEach(row => {
        const name = row.querySelector('.item-name').value;
        const quantity = parseFloat(row.querySelector('.item-quantity').value || 0);
        const price = parseFloat(row.querySelector('.item-price').value || 0);
        const gst = row.querySelector('.item-gst').value;
        const hsn = row.querySelector('.item-hsn').value;

        if (name && quantity && price) {
            items.push({ name, quantity, price, gst, hsn });
        }
    });

    if (items.length === 0) {
        alert('Please add at least one item');
        return;
    }

    const subtotal = parseFloat(document.getElementById('invoiceSubtotal').textContent.replace('₹', ''));
    const cgst = parseFloat(document.getElementById('invoiceCGST').textContent.replace('₹', ''));
    const sgst = parseFloat(document.getElementById('invoiceSGST').textContent.replace('₹', ''));
    const total = parseFloat(document.getElementById('invoiceTotal').textContent.replace('₹', ''));

    const invoice = {
        id: Date.now(),
        invoiceNumber: document.getElementById('invoiceNumber').value,
        date: document.getElementById('invoiceDate').value,
        dueDate: document.getElementById('dueDate').value,
        type: document.getElementById('invoiceType').value,
        customerName: document.getElementById('customerName').value,
        customerAddress: document.getElementById('customerAddress').value,
        customerGST: document.getElementById('customerGST').value,
        customerPhone: document.getElementById('customerPhone').value,
        customerEmail: document.getElementById('customerEmail').value,
        items: items,
        subtotal: subtotal,
        cgst: cgst,
        sgst: sgst,
        gstAmount: cgst + sgst,
        total: total,
        notes: document.getElementById('invoiceNotes').value,
        status: 'pending'
    };

    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));
    firmData.invoices.push(invoice);
    localStorage.setItem(firmDataKey, JSON.stringify(firmData));

    alert('Invoice created successfully!');
    closeModal('createInvoiceModal');
    loadInvoices();
    this.reset();
    calculateInvoiceTotal();
});

function loadInvoices() {
    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));
    const tbody = document.getElementById('invoiceList');

    if (!firmData.invoices || firmData.invoices.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="no-data">No invoices yet</td></tr>';
        updateInvoiceStats(0, 0, 0);
        return;
    }

    let totalInvoices = firmData.invoices.length;
    let paidAmount = 0;
    let pendingAmount = 0;

    tbody.innerHTML = firmData.invoices.map(invoice => {
        if (invoice.status === 'paid') {
            paidAmount += invoice.total;
        } else {
            pendingAmount += invoice.total;
        }

        return `
            <tr>
                <td>${invoice.invoiceNumber}</td>
                <td>${new Date(invoice.date).toLocaleDateString()}</td>
                <td>${invoice.customerName}</td>
                <td>${invoice.type}</td>
                <td>₹${invoice.total.toFixed(2)}</td>
                <td>
                    <select onchange="updateInvoiceStatus(${invoice.id}, this.value)" style="padding: 5px;">
                        <option value="pending" ${invoice.status === 'pending' ? 'selected' : ''}>Pending</option>
                        <option value="paid" ${invoice.status === 'paid' ? 'selected' : ''}>Paid</option>
                        <option value="overdue" ${invoice.status === 'overdue' ? 'selected' : ''}>Overdue</option>
                    </select>
                </td>
                <td>
                    <button class="btn-secondary" onclick="viewInvoice(${invoice.id})">View</button>
                    <button class="btn-remove" onclick="deleteInvoice(${invoice.id})">Delete</button>
                </td>
            </tr>
        `;
    }).join('');

    updateInvoiceStats(totalInvoices, paidAmount, pendingAmount);
}

function updateInvoiceStats(total, paid, pending) {
    document.getElementById('totalInvoices').textContent = total;
    document.getElementById('paidInvoices').textContent = `₹${paid.toFixed(2)}`;
    document.getElementById('pendingInvoices').textContent = `₹${pending.toFixed(2)}`;
}

function updateInvoiceStatus(invoiceId, newStatus) {
    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));

    const invoice = firmData.invoices.find(i => i.id === invoiceId);
    if (invoice) {
        invoice.status = newStatus;
        localStorage.setItem(firmDataKey, JSON.stringify(firmData));
        loadInvoices();
    }
}

function viewInvoice(invoiceId) {
    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));
    const invoice = firmData.invoices.find(i => i.id === invoiceId);

    if (!invoice) return;

    const firm = getCurrentFirm();

    const previewContent = document.getElementById('invoicePreviewContent');
    previewContent.innerHTML = `
        <div class="invoice-preview">
            <div style="text-align: center; margin-bottom: 30px;">
                <h2>${firm.firmName}</h2>
                <p>${firm.firmAddress}</p>
                <p>GST: ${firm.gstNumber} | PAN: ${firm.panNumber}</p>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px;">
                <div>
                    <h4>Bill To:</h4>
                    <p><strong>${invoice.customerName}</strong></p>
                    <p>${invoice.customerAddress || ''}</p>
                    <p>GST: ${invoice.customerGST || 'N/A'}</p>
                    <p>Phone: ${invoice.customerPhone || ''}</p>
                </div>
                <div style="text-align: right;">
                    <h4>Invoice Details:</h4>
                    <p><strong>Invoice #:</strong> ${invoice.invoiceNumber}</p>
                    <p><strong>Date:</strong> ${new Date(invoice.date).toLocaleDateString()}</p>
                    <p><strong>Due Date:</strong> ${new Date(invoice.dueDate).toLocaleDateString()}</p>
                    <p><strong>Status:</strong> ${invoice.status.toUpperCase()}</p>
                </div>
            </div>

            <table class="report-table">
                <thead>
                    <tr>
                        <th>Item</th>
                        <th>HSN</th>
                        <th>Qty</th>
                        <th>Price</th>
                        <th>GST %</th>
                        <th>Amount</th>
                    </tr>
                </thead>
                <tbody>
                    ${invoice.items.map(item => `
                        <tr>
                            <td>${item.name}</td>
                            <td>${item.hsn || '-'}</td>
                            <td>${item.quantity}</td>
                            <td>₹${item.price.toFixed(2)}</td>
                            <td>${item.gst}%</td>
                            <td>₹${(item.quantity * item.price).toFixed(2)}</td>
                        </tr>
                    `).join('')}
                </tbody>
                <tfoot>
                    <tr><td colspan="5" style="text-align: right;">Subtotal:</td><td>₹${invoice.subtotal.toFixed(2)}</td></tr>
                    <tr><td colspan="5" style="text-align: right;">CGST:</td><td>₹${invoice.cgst.toFixed(2)}</td></tr>
                    <tr><td colspan="5" style="text-align: right;">SGST:</td><td>₹${invoice.sgst.toFixed(2)}</td></tr>
                    <tr><td colspan="5" style="text-align: right;"><strong>Total:</strong></td><td><strong>₹${invoice.total.toFixed(2)}</strong></td></tr>
                </tfoot>
            </table>

            ${invoice.notes ? `<div style="margin-top: 20px;"><strong>Notes:</strong><p>${invoice.notes}</p></div>` : ''}
        </div>
    `;

    document.getElementById('invoicePreviewModal').style.display = 'block';
}

function previewInvoice() {
    alert('Preview functionality - Save the invoice first to view full preview');
}

function downloadInvoice() {
    alert('PDF download functionality would be implemented with a library like jsPDF');
}

function printInvoice() {
    window.print();
}

function deleteInvoice(invoiceId) {
    if (!confirm('Are you sure you want to delete this invoice?')) return;

    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));

    firmData.invoices = firmData.invoices.filter(i => i.id !== invoiceId);
    localStorage.setItem(firmDataKey, JSON.stringify(firmData));

    alert('Invoice deleted successfully!');
    loadInvoices();
}

function searchInvoices() {
    const searchTerm = document.getElementById('searchInvoice').value.toLowerCase();
    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));
    const tbody = document.getElementById('invoiceList');

    const filtered = firmData.invoices.filter(inv =>
        inv.invoiceNumber.toLowerCase().includes(searchTerm) ||
        inv.customerName.toLowerCase().includes(searchTerm)
    );

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="no-data">No matching invoices found</td></tr>';
        return;
    }

    tbody.innerHTML = filtered.map(invoice => `
        <tr>
            <td>${invoice.invoiceNumber}</td>
            <td>${new Date(invoice.date).toLocaleDateString()}</td>
            <td>${invoice.customerName}</td>
            <td>${invoice.type}</td>
            <td>₹${invoice.total.toFixed(2)}</td>
            <td>
                <select onchange="updateInvoiceStatus(${invoice.id}, this.value)" style="padding: 5px;">
                    <option value="pending" ${invoice.status === 'pending' ? 'selected' : ''}>Pending</option>
                    <option value="paid" ${invoice.status === 'paid' ? 'selected' : ''}>Paid</option>
                    <option value="overdue" ${invoice.status === 'overdue' ? 'selected' : ''}>Overdue</option>
                </select>
            </td>
            <td>
                <button class="btn-secondary" onclick="viewInvoice(${invoice.id})">View</button>
                <button class="btn-remove" onclick="deleteInvoice(${invoice.id})">Delete</button>
            </td>
        </tr>
    `).join('');
}

function filterInvoices() {
    const status = document.getElementById('statusFilter').value;

    if (!status) {
        loadInvoices();
        return;
    }

    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));
    const tbody = document.getElementById('invoiceList');

    const filtered = firmData.invoices.filter(inv => inv.status === status);

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="no-data">No invoices with this status</td></tr>';
        return;
    }

    tbody.innerHTML = filtered.map(invoice => `
        <tr>
            <td>${invoice.invoiceNumber}</td>
            <td>${new Date(invoice.date).toLocaleDateString()}</td>
            <td>${invoice.customerName}</td>
            <td>${invoice.type}</td>
            <td>₹${invoice.total.toFixed(2)}</td>
            <td>
                <select onchange="updateInvoiceStatus(${invoice.id}, this.value)" style="padding: 5px;">
                    <option value="pending" ${invoice.status === 'pending' ? 'selected' : ''}>Pending</option>
                    <option value="paid" ${invoice.status === 'paid' ? 'selected' : ''}>Paid</option>
                    <option value="overdue" ${invoice.status === 'overdue' ? 'selected' : ''}>Overdue</option>
                </select>
            </td>
            <td>
                <button class="btn-secondary" onclick="viewInvoice(${invoice.id})">View</button>
                <button class="btn-remove" onclick="deleteInvoice(${invoice.id})">Delete</button>
            </td>
        </tr>
    `).join('');
}

// Load invoices on page load
loadInvoices();
