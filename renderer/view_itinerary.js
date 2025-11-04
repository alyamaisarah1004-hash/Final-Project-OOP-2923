const { ipcRenderer } = require('electron');
let itineraries = [];

// Request itineraries after DOM loaded
// This runs when page finishes loading and asks the main process for saved itineraries
window.addEventListener('DOMContentLoaded', () => {
  ipcRenderer.send('get-itineraries');
});

// Receive itineraries from main process
//handles the response when main process sends itinerary data
ipcRenderer.on('send-itineraries', (event, data) => {
  itineraries = data || [];
  renderTable();
});

// Receive update success
ipcRenderer.on('update-success', (event, message) => {
  alert(message);
  closeUpdateModal(); // close popup
  ipcRenderer.send('get-itineraries'); // Refresh the list after update
});

// Receive update failure
ipcRenderer.on('update-failed', (event, message) => {
  alert(message);
});

// Handle Plan Trip button in header
document.getElementById('planTripBtn').addEventListener('click', () => {
  // Redirect to main page for country search
  window.location.href = 'index.html';
});

// Display all itineraries in the table
function renderTable() {
  const tbody = document.getElementById('itineraryList');
  tbody.innerHTML = '';

  // Show message if no itineraries exist
  if (itineraries.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 40px; color: #666;">No itineraries saved yet. Start by creating your first itinerary!</td></tr>`;
    return;
  }

  // Table row for itinerary
  itineraries.forEach((item, index) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${item.country || '-'}</td>
      <td>${item.date || '-'}</td>
      <td>${item.duration || '-'}</td>
      <td>${item.plan ? (item.plan.length > 50 ? item.plan.substring(0, 50) + '...' : item.plan) : '-'}</td>
      <td>${item.theme || '-'}</td>
      <td>${item.transport || '-'}</td>
      <td>${item.budget ? 'MYR ' + item.budget : '-'}</td>
      <td>${item.notes || '-'}</td>
      <td>${item.attractions || '-'}</td>
      <td>${item.packing|| '-'}</td>
      <td>
        <div class="action-buttons">
          <button class="updateBtn" data-index="${index}">
            <i>✏️</i>
            <span>Update</span>
          </button>
          <button class="deleteBtn" data-index="${index}">
            <i>🗑️</i>
            <span>Delete</span>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(row); // Add row
  });

  attachActionListeners(); // Add click handlers to the new buttons
}

// Attach event listeners to update and delete buttons
function attachActionListeners() {
  document.querySelectorAll('.updateBtn').forEach(btn =>
    btn.addEventListener('click', handleUpdate)
  );
  document.querySelectorAll('.deleteBtn').forEach(btn =>
    btn.addEventListener('click', handleDelete)
  );
}

// Handle Update button click - opens edit popup with current data
function handleUpdate(e) {
  const index = parseInt(e.target.closest('.updateBtn').dataset.index);
  const itinerary = itineraries[index];
  
  // Fill the form with current data
  document.getElementById('updateIndex').value = index;
  document.getElementById('updateCountry').value = itinerary.country || '';
  document.getElementById('updateDate').value = itinerary.date || '';
  document.getElementById('updateDuration').value = itinerary.duration || '';
  document.getElementById('updatePlan').value = itinerary.plan || '';
  document.getElementById('updateTheme').value = itinerary.theme || 'Adventure';
  document.getElementById('updateTransport').value = itinerary.transport || 'Car';
  document.getElementById('updateBudget').value = itinerary.budget || '';
  document.getElementById('updateNotes').value = itinerary.notes || '';
  document.getElementById('updateAttractions').value = itinerary.attractions || '';
  document.getElementById('updatePacking').value = itinerary.packing || '';
  
  // Show the edit popup
  document.getElementById('updateModal').style.display = 'block';
}

// Handle update form submission
document.getElementById('updateForm').addEventListener('submit', (e) => {
  e.preventDefault();
  
  const index = parseInt(document.getElementById('updateIndex').value);
  const updatedItinerary = {
    country: document.getElementById('updateCountry').value.trim(),
    date: document.getElementById('updateDate').value,
    duration: document.getElementById('updateDuration').value,
    plan: document.getElementById('updatePlan').value.trim(),
    theme: document.getElementById('updateTheme').value,
    transport: document.getElementById('updateTransport').value,
    budget: document.getElementById('updateBudget').value,
    notes: document.getElementById('updateNotes').value.trim(),
    attractions: document.getElementById('updateAttractions').value.trim(),
    packing: document.getElementById('updatePacking').value.trim()
  };
  
  // Validate required fields
  if (!updatedItinerary.country || !updatedItinerary.date || !updatedItinerary.duration || !updatedItinerary.budget) {
    alert('Please fill all required fields (Date, Duration, and Budget).');
    return;
  }

  // Validate country name
  if (updatedItinerary.country.length < 2) {
    alert('Please enter a valid country name.');
    return;
  }
  
  // Send update to main process to save file
  ipcRenderer.send('update-itinerary', { index, itinerary: updatedItinerary });
});

// Close update popup
function closeUpdateModal() {
  document.getElementById('updateModal').style.display = 'none';
  document.getElementById('updateForm').reset(); // Clear form
}

// Modal close handlers
document.querySelector('.close').addEventListener('click', closeUpdateModal);
document.getElementById('cancelUpdate').addEventListener('click', closeUpdateModal);

// Close modal/update popup when clicking outside
window.addEventListener('click', (e) => {
  const modal = document.getElementById('updateModal');
  if (e.target === modal) {
    closeUpdateModal();
  }
});

// Delete itinerary
function handleDelete(e) {
  const index = parseInt(e.target.closest('.deleteBtn').dataset.index);
  // Confirmation before deleting
  if (!confirm('Are you sure you want to delete this itinerary?')) return;

  ipcRenderer.send('delete-itinerary', index);
  // Send delete request to main process
  alert('Itinerary deleted successfully!');
  itineraries.splice(index, 1);
  renderTable(); // refresh the table display
}

