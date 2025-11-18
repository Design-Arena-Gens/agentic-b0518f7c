// Inventory Management Logic

const firmId = checkAuth();

function showAddItemModal() {
    document.getElementById('addItemModal').style.display = 'block';
    document.getElementById('purchaseDate').valueAsDate = new Date();
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

document.getElementById('addItemForm').addEventListener('submit', function(e) {
    e.preventDefault();

    const item = {
        id: Date.now(),
        itemName: document.getElementById('itemName').value,
        itemCategory: document.getElementById('itemCategory').value,
        itemDescription: document.getElementById('itemDescription').value,
        supplierName: document.getElementById('supplierName').value,
        invoiceNumber: document.getElementById('invoiceNumber').value,
        purchaseDate: document.getElementById('purchaseDate').value,
        purchaseCost: parseFloat(document.getElementById('purchaseCost').value),
        salesPrice: parseFloat(document.getElementById('salesPrice').value),
        hsnCode: document.getElementById('hsnCode').value,
        gstPercentage: document.getElementById('gstPercentage').value,
        quantity: parseInt(document.getElementById('quantity').value),
        unit: document.getElementById('unit').value,
        reorderLevel: parseInt(document.getElementById('reorderLevel').value || 0)
    };

    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));
    firmData.inventory.push(item);
    localStorage.setItem(firmDataKey, JSON.stringify(firmData));

    alert('Inventory item added successfully!');
    closeModal('addItemModal');
    loadInventory();
    this.reset();
});

function loadInventory() {
    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));
    const tbody = document.getElementById('inventoryList');

    if (!firmData.inventory || firmData.inventory.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="no-data">No inventory items yet</td></tr>';
        updateInventoryStats(0, 0, 0);
        return;
    }

    let totalValue = 0;
    let lowStock = 0;
    const categories = new Set();

    tbody.innerHTML = firmData.inventory.map(item => {
        const itemValue = item.purchaseCost * item.quantity;
        totalValue += itemValue;
        categories.add(item.itemCategory);

        if (item.quantity <= item.reorderLevel) {
            lowStock++;
        }

        return `
            <tr>
                <td>${item.itemName}</td>
                <td>${item.itemCategory || '-'}</td>
                <td>${item.hsnCode || '-'}</td>
                <td>₹${item.purchaseCost.toFixed(2)}</td>
                <td>₹${item.salesPrice.toFixed(2)}</td>
                <td>${item.gstPercentage || '0'}%</td>
                <td>${item.quantity} ${item.unit || 'pcs'}</td>
                <td>₹${itemValue.toFixed(2)}</td>
                <td>
                    <button class="btn-secondary" onclick="editItem(${item.id})">Edit</button>
                    <button class="btn-remove" onclick="deleteItem(${item.id})">Delete</button>
                </td>
            </tr>
        `;
    }).join('');

    updateInventoryStats(firmData.inventory.length, totalValue, lowStock);
    updateCategoryFilter(categories);
}

function updateInventoryStats(totalItems, totalValue, lowStock) {
    document.getElementById('totalItems').textContent = totalItems;
    document.getElementById('totalValue').textContent = `₹${totalValue.toFixed(2)}`;
    document.getElementById('lowStockItems').textContent = lowStock;
}

function updateCategoryFilter(categories) {
    const filter = document.getElementById('categoryFilter');
    const currentValue = filter.value;

    filter.innerHTML = '<option value="">All Categories</option>';
    categories.forEach(cat => {
        if (cat) {
            filter.innerHTML += `<option value="${cat}">${cat}</option>`;
        }
    });

    filter.value = currentValue;
}

function searchInventory() {
    const searchTerm = document.getElementById('searchInventory').value.toLowerCase();
    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));
    const tbody = document.getElementById('inventoryList');

    const filtered = firmData.inventory.filter(item =>
        item.itemName.toLowerCase().includes(searchTerm) ||
        (item.itemCategory && item.itemCategory.toLowerCase().includes(searchTerm)) ||
        (item.hsnCode && item.hsnCode.toLowerCase().includes(searchTerm))
    );

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="no-data">No matching items found</td></tr>';
        return;
    }

    tbody.innerHTML = filtered.map(item => {
        const itemValue = item.purchaseCost * item.quantity;
        return `
            <tr>
                <td>${item.itemName}</td>
                <td>${item.itemCategory || '-'}</td>
                <td>${item.hsnCode || '-'}</td>
                <td>₹${item.purchaseCost.toFixed(2)}</td>
                <td>₹${item.salesPrice.toFixed(2)}</td>
                <td>${item.gstPercentage || '0'}%</td>
                <td>${item.quantity} ${item.unit || 'pcs'}</td>
                <td>₹${itemValue.toFixed(2)}</td>
                <td>
                    <button class="btn-secondary" onclick="editItem(${item.id})">Edit</button>
                    <button class="btn-remove" onclick="deleteItem(${item.id})">Delete</button>
                </td>
            </tr>
        `;
    }).join('');
}

function filterInventory() {
    const category = document.getElementById('categoryFilter').value;

    if (!category) {
        loadInventory();
        return;
    }

    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));
    const tbody = document.getElementById('inventoryList');

    const filtered = firmData.inventory.filter(item => item.itemCategory === category);

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="no-data">No items in this category</td></tr>';
        return;
    }

    tbody.innerHTML = filtered.map(item => {
        const itemValue = item.purchaseCost * item.quantity;
        return `
            <tr>
                <td>${item.itemName}</td>
                <td>${item.itemCategory || '-'}</td>
                <td>${item.hsnCode || '-'}</td>
                <td>₹${item.purchaseCost.toFixed(2)}</td>
                <td>₹${item.salesPrice.toFixed(2)}</td>
                <td>${item.gstPercentage || '0'}%</td>
                <td>${item.quantity} ${item.unit || 'pcs'}</td>
                <td>₹${itemValue.toFixed(2)}</td>
                <td>
                    <button class="btn-secondary" onclick="editItem(${item.id})">Edit</button>
                    <button class="btn-remove" onclick="deleteItem(${item.id})">Delete</button>
                </td>
            </tr>
        `;
    }).join('');
}

function editItem(itemId) {
    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));
    const item = firmData.inventory.find(i => i.id === itemId);

    if (!item) return;

    document.getElementById('editItemId').value = item.id;
    document.getElementById('editItemName').value = item.itemName;
    document.getElementById('editPurchaseCost').value = item.purchaseCost;
    document.getElementById('editSalesPrice').value = item.salesPrice;
    document.getElementById('editQuantity').value = item.quantity;

    document.getElementById('editItemModal').style.display = 'block';
}

document.getElementById('editItemForm').addEventListener('submit', function(e) {
    e.preventDefault();

    const itemId = parseInt(document.getElementById('editItemId').value);
    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));

    const itemIndex = firmData.inventory.findIndex(i => i.id === itemId);
    if (itemIndex === -1) return;

    firmData.inventory[itemIndex].itemName = document.getElementById('editItemName').value;
    firmData.inventory[itemIndex].purchaseCost = parseFloat(document.getElementById('editPurchaseCost').value);
    firmData.inventory[itemIndex].salesPrice = parseFloat(document.getElementById('editSalesPrice').value);
    firmData.inventory[itemIndex].quantity = parseInt(document.getElementById('editQuantity').value);

    localStorage.setItem(firmDataKey, JSON.stringify(firmData));

    alert('Item updated successfully!');
    closeModal('editItemModal');
    loadInventory();
});

function deleteItem(itemId) {
    if (!confirm('Are you sure you want to delete this item?')) return;

    const firmDataKey = `firmData_${firmId}`;
    const firmData = JSON.parse(localStorage.getItem(firmDataKey));

    firmData.inventory = firmData.inventory.filter(i => i.id !== itemId);
    localStorage.setItem(firmDataKey, JSON.stringify(firmData));

    alert('Item deleted successfully!');
    loadInventory();
}

// Load inventory on page load
loadInventory();
