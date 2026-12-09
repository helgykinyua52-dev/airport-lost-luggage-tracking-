// --- Core System State Engine ---
document.addEventListener("DOMContentLoaded", () => {
    initMockData();
    handleStaffLogin();
    
    if (document.getElementById("reportsTableBody")) {
        renderReportsTable();
        listenToSearch();
    }
    
    if (document.getElementById("currentStatusLabel")) {
        updatePassengerView();
    }
    
    listenToForms();
});

// Automatically sync changes when switching between Passenger and Staff tabs
window.addEventListener("storage", () => {
    if (document.getElementById("reportsTableBody")) {
        renderReportsTable();
    }
    if (document.getElementById("currentStatusLabel")) {
        updatePassengerView();
    }
});

// Seed data inside memory for instant testing
function initMockData() {
    if (!localStorage.getItem("luggage_reports")) {
        const defaultReports = [
            {
                id: "TRK-9831",
                name: "Alice Mwangi",
                flight: "KQ 502",
                type: "Suitcase",
                color: "Red",
                desc: "Has a yellow ribbon on the top handle.",
                status: "Reported",
                pickup: ""
            }
        ];
        localStorage.setItem("luggage_reports", JSON.stringify(defaultReports));
    }
}

// --- Staff PIN Authentication ---
function handleStaffLogin() {
    const loginForm = document.getElementById("staffLoginForm");
    if (!loginForm) return;

    // Keep unlocked during the current browser session
    if (sessionStorage.getItem("staff_authenticated") === "true") {
        document.getElementById("staffLoginCard").classList.add("hidden");
        document.getElementById("staffDashboardCard").classList.remove("hidden");
    }

    loginForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const pin = document.getElementById("staffPin").value.trim();
        if (pin === "1234") {
            sessionStorage.setItem("staff_authenticated", "true");
            document.getElementById("staffLoginCard").classList.add("hidden");
            document.getElementById("staffDashboardCard").classList.remove("hidden");
        } else {
            alert("Invalid Staff PIN. Try 1234.");
        }
    });
}

// --- Render Operations ---
function renderReportsTable(filterText = "") {
    const tableBody = document.getElementById("reportsTableBody");
    if (!tableBody) return;

    const reports = JSON.parse(localStorage.getItem("luggage_reports")) || [];
    tableBody.innerHTML = "";

    const filtered = reports.filter(r => 
        r.name.toLowerCase().includes(filterText.toLowerCase()) || 
        r.flight.toLowerCase().includes(filterText.toLowerCase())
    );

    if (filtered.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center;">No reports found matching query.</td></tr>`;
        return;
    }

    filtered.forEach(r => {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td><strong>${r.id}</strong></td>
            <td>${r.name}<br><small>${r.flight}</small></td>
            <td>${r.color} ${r.type}<br><small>${r.desc}</small></td>
            <td><span class="badge ${r.status === 'Found' ? 'badge-found' : 'badge-pending'}">${r.status}</span></td>
            <td>
                ${r.status === 'Reported' 
                    ? `<span class="action-link" onclick="openRecoveryPanel('${r.id}')">Assign Pickup</span>` 
                    : `<small>${r.pickup}</small>`
                }
            </td>
        `;
        tableBody.appendChild(row);
    });
}

function listenToSearch() {
    const searchBar = document.getElementById("searchBar");
    if (!searchBar) return;

    searchBar.addEventListener("input", (e) => {
        renderReportsTable(e.target.value.trim());
    });
}

// --- Form Submissions Handling ---
function listenToForms() {
    // 1. Passenger Form Submission Handler (REQ-1)
    const passengerForm = document.getElementById("passengerForm");
    if (passengerForm) {
        passengerForm.addEventListener("submit", (e) => {
            e.preventDefault();
            
            const name = document.getElementById("passengerName").value.trim();
            const flight = document.getElementById("flightNumber").value.trim();
            const type = document.getElementById("bagType").value;
            const color = document.getElementById("bagColor").value;
            const desc = document.getElementById("description").value.trim();
            
            const newReport = {
                id: "TRK-" + Math.floor(1000 + Math.random() * 9000),
                name, flight, type, color, desc,
                status: "Reported",
                pickup: ""
            };

            const reports = JSON.parse(localStorage.getItem("luggage_reports")) || [];
            reports.push(newReport);
            localStorage.setItem("luggage_reports", JSON.stringify(reports));
            localStorage.setItem("current_user_tracking_id", newReport.id);
            
            passengerForm.reset();
            alert(`Success! Lost luggage report registered. Tracking ID: ${newReport.id}`);
            
            updatePassengerView();
        });
    }

    // 2. Staff Recovery Form Submission Handler (REQ-2)
    const recoveryForm = document.getElementById("recoveryForm");
    if (recoveryForm) {
        recoveryForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const id = document.getElementById("selectedReportId").value;
            const pickup = document.getElementById("pickupLocation").value.trim();

            const reports = JSON.parse(localStorage.getItem("luggage_reports")) || [];
            const index = reports.findIndex(r => r.id === id);

            if (index !== -1) {
                reports[index].status = "Found";
                reports[index].pickup = pickup;
                localStorage.setItem("luggage_reports", JSON.stringify(reports));
            }

            document.getElementById("recoveryActionArea").classList.add("hidden");
            recoveryForm.reset();
            
            renderReportsTable();
        });
    }
}

// --- Interface Bridges ---
window.openRecoveryPanel = function(id) {
    document.getElementById("recoveryActionArea").classList.remove("hidden");
    document.getElementById("selectedReportId").value = id;
    document.getElementById("pickupLocation").focus();
}

function updatePassengerView() {
    const currentId = localStorage.getItem("current_user_tracking_id");
    const alertBox = document.getElementById("notificationAlert");
    const statusLabel = document.getElementById("currentStatusLabel");
    if (!statusLabel) return;
    
    if (!currentId) {
        alertBox.classList.add("hidden");
        statusLabel.className = "badge badge-pending";
        statusLabel.textContent = "No Active Report";
        return;
    }

    const reports = JSON.parse(localStorage.getItem("luggage_reports")) || [];
    const activeReport = reports.find(r => r.id === currentId);

    if (activeReport) {
        statusLabel.textContent = `${activeReport.status} (ID: ${activeReport.id})`;
        if (activeReport.status === "Found") {
            statusLabel.className = "badge badge-found";
            alertBox.classList.remove("hidden");
            document.getElementById("notificationMessage").textContent = `Hello ${activeReport.name}, your matching ${activeReport.color} ${activeReport.type} has been recovered! Please claim it at: ${activeReport.pickup}.`;
        } else {
            statusLabel.className = "badge badge-pending";
            alertBox.classList.add("hidden");
        }
    }
}
