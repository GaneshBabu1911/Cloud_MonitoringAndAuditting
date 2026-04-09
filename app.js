// CloudTrail Event Mock Data Generator

const AWS_SERVICES = [
    { name: 'EC2', iconColor: '#F58536' },
    { name: 'S3', iconColor: '#E7157B' },
    { name: 'IAM', iconColor: '#DD344C' },
    { name: 'Lambda', iconColor: '#FA7E14' },
    { name: 'CloudTrail', iconColor: '#CC2264' }
];

const EVENT_NAMES = {
    'EC2': ['DescribeInstances', 'RunInstances', 'TerminateInstances', 'AuthorizeSecurityGroupIngress'],
    'S3': ['PutObject', 'GetObject', 'DeleteBucket', 'ListBuckets', 'PutBucketAcl'],
    'IAM': ['CreateUser', 'AttachUserPolicy', 'ConsoleLogin', 'AssumeRole'],
    'Lambda': ['Invoke', 'UpdateFunctionCode', 'CreateFunction'],
    'CloudTrail': ['StopLogging', 'UpdateTrail', 'LookupEvents']
};

const USERS = [
    'root', 'admin-user', 'dev-jenna', 'dev-marc', 'system-role-ec2', 'jenkins-ci-bot', 'audit-role'
];

const SOURCE_IPS = [
    '192.168.1.45', '10.0.0.12', '203.0.113.50', '198.51.100.22', 'AWS Internal', '172.31.14.9'
];

// Utility: Generate a random number between min and max
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// State management
let allLogs = [];
let filteredLogs = [];
let activityChartInstance = null;
let currentView = 'dashboard';

// Generate Mock Data
function generateMockCloudTrailLogs(count = 250) {
    const logs = [];
    const now = new Date();
    
    for (let i = 0; i < count; i++) {
        const eventTime = new Date(now.getTime() - rand(0, 24 * 60 * 60 * 1000));
        const serviceObj = AWS_SERVICES[rand(0, AWS_SERVICES.length - 1)];
        const serviceName = serviceObj.name;
        const possibleEvents = EVENT_NAMES[serviceName];
        const eventName = possibleEvents[rand(0, possibleEvents.length - 1)];
        const user = USERS[rand(0, USERS.length - 1)];
        const sourceIp = SOURCE_IPS[rand(0, SOURCE_IPS.length - 1)];
        
        // Force some patterns for alerts
        let isError = Math.random() > 0.85;
        // make 192.168.1.45 trigger a lot of errors
        if (sourceIp === '192.168.1.45' && Math.random() > 0.5) isError = true;

        const status = isError ? 'AccessDenied' : 'Success';

        logs.push({
            id: 'evt-' + Math.random().toString(36).substr(2, 9),
            eventTime: eventTime,
            service: serviceName,
            serviceColor: serviceObj.iconColor,
            eventName: eventName,
            userIdentity: user,
            sourceIp: sourceIp,
            status: status
        });
    }
    return logs.sort((a, b) => b.eventTime - a.eventTime);
}

// Format relative time (e.g., "5 mins ago")
function timeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    let interval = seconds / 3600;
    if (interval >= 1) return Math.floor(interval) + " h ago";
    interval = seconds / 60;
    if (interval >= 1) return Math.floor(interval) + " m ago";
    return Math.floor(seconds) + " s ago";
}

/* ================= NAV SPA LOGIC ================= */
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item[data-target]');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = item.getAttribute('data-target');
            switchView(targetId);
        });
    });

    const gotoHistoryBtn = document.querySelector('.goto-history-btn');
    if (gotoHistoryBtn) {
        gotoHistoryBtn.addEventListener('click', () => switchView('history'));
    }
}

function switchView(viewId) {
    // Update nav active state
    document.querySelectorAll('.nav-item[data-target]').forEach(el => el.classList.remove('active'));
    const activeNav = document.querySelector(`.nav-item[data-target="${viewId}"]`);
    if (activeNav) activeNav.classList.add('active');

    // Update section visibility
    document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));
    document.getElementById('view-' + viewId).classList.add('active');

    currentView = viewId;
    
    // Trigger specific renders if needed
    if (viewId === 'history') renderHistoryTable();
    if (viewId === 'alerts') renderAlerts();
    if (viewId === 'iam') renderIAMModule();
}

/* ================= LOGIN LOGIC ================= */
function setupLogin() {
    const loginBtn = document.getElementById('login-btn');
    const uInput = document.getElementById('login-user');
    const pInput = document.getElementById('login-pass');
    const secAdminBtn = document.getElementById('security-admin-btn');
    const closeLoginBtn = document.getElementById('close-login-btn');
    
    if (secAdminBtn) {
        secAdminBtn.addEventListener('click', () => {
            document.getElementById('login-view').style.display = 'flex';
        });
    }

    if (closeLoginBtn) {
        closeLoginBtn.addEventListener('click', () => {
            document.getElementById('login-view').style.display = 'none';
        });
    }
    
    const handleLogin = () => {
        const u = uInput.value;
        const p = pInput.value;
        if (u === 'admin' && p === 'admin') {
            document.getElementById('login-view').style.display = 'none';
            // Re-fetch or update dashboard metrics here after re-login
            updateDashboardData();
        } else {
            document.getElementById('login-error').style.display = 'block';
        }
    };

    if (loginBtn) {
        loginBtn.addEventListener('click', handleLogin);
        pInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleLogin();
        });
    }
}

/* ================= DASHBOARD RENDERING ================= */
const sensitiveEvents = ['StopLogging', 'DeleteBucket', 'TerminateInstances', 'AttachUserPolicy'];

function updateDashboardData() {
    allLogs = generateMockCloudTrailLogs(300);
    filteredLogs = [...allLogs];

    // KPIs
    document.getElementById('kpi-total').innerText = (12400 + rand(50, 200)).toLocaleString();
    
    const deniedCount = allLogs.filter(l => l.status === 'AccessDenied').length;
    document.getElementById('kpi-denied').innerText = deniedCount * 12;
    
    const sensitiveCount = allLogs.filter(l => sensitiveEvents.includes(l.eventName)).length;
    document.getElementById('kpi-sensitive').innerText = sensitiveCount;
    
    const uniqueUsers = new Set(allLogs.map(l => l.userIdentity)).size;
    document.getElementById('kpi-users').innerText = 35 + uniqueUsers;

    // Render Mini Table
    renderTableList('dashboardEventsTableBody', allLogs.slice(0, 5), true);
    
    // Chart
    renderChart(allLogs);
    
    // Auto-calculate alerts to update badge
    calculateAlerts();
}

function renderTableList(tbodyId, logsToRender, isDashboard = false) {
    const tableBody = document.getElementById(tbodyId);
    if (!tableBody) return;
    tableBody.innerHTML = '';
    
    logsToRender.forEach(log => {
        const tr = document.createElement('tr');
        
        let badgeClass = 'badge-success';
        if (log.status === 'AccessDenied') badgeClass = 'badge-error';

        let eventNameHtml = `<span class="mono-text">${log.eventName}</span>`;
        if (sensitiveEvents.includes(log.eventName)) {
            eventNameHtml = `<span class="mono-text" style="color: var(--accent-orange); border: 1px solid var(--accent-orange)">${log.eventName}</span>`;
        }

        if (isDashboard) {
            tr.innerHTML = `
                <td class="text-secondary">${timeAgo(log.eventTime)}</td>
                <td>
                    <div class="service-tag">
                        <div class="service-icon" style="background-color: ${log.serviceColor}20; border: 1px solid ${log.serviceColor}"></div>
                        ${log.service}
                    </div>
                </td>
                <td>${eventNameHtml}</td>
                <td><span class="mono-text">${log.userIdentity}</span></td>
                <td><span class="badge-status ${badgeClass}">${log.status}</span></td>
            `;
        } else {
            tr.innerHTML = `
                <td><span class="text-secondary" style="font-size:0.75rem">${log.id}</span></td>
                <td class="text-secondary">${timeAgo(log.eventTime)}<br><span style="font-size:0.7rem; opacity:0.5">${log.eventTime.toLocaleTimeString()}</span></td>
                <td>
                    <div class="service-tag">
                        <div class="service-icon" style="background-color: ${log.serviceColor}20; border: 1px solid ${log.serviceColor}"></div>
                        ${log.service}
                    </div>
                </td>
                <td>${eventNameHtml}</td>
                <td><span class="mono-text">${log.userIdentity}</span></td>
                <td class="text-secondary">${log.sourceIp}</td>
                <td><span class="badge-status ${badgeClass}">${log.status}</span></td>
            `;
        }
        tableBody.appendChild(tr);
    });
}

function renderChart(logs) {
    const ctx = document.getElementById('activityChart');
    if (!ctx) return;
    
    const hourlyData = Array(24).fill(0);
    const errorData = Array(24).fill(0);
    const now = new Date();
    
    logs.forEach(log => {
        const hoursAgo = Math.floor((now - log.eventTime) / (1000 * 60 * 60));
        if (hoursAgo < 24) {
            hourlyData[23 - hoursAgo] += rand(20, 50); 
            if (log.status === 'AccessDenied') {
                errorData[23 - hoursAgo] += rand(2, 8);
            }
        }
    });

    const labels = [];
    for (let i = 23; i >= 0; i--) {
        const d = new Date(now.getTime() - (i * 60 * 60 * 1000));
        labels.push(d.getHours() + ':00');
    }

    if (activityChartInstance) activityChartInstance.destroy();

    Chart.defaults.color = '#94A3B8';
    Chart.defaults.font.family = "'Outfit', sans-serif";

    activityChartInstance = new Chart(ctx.getContext('2d'), {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Total API Calls', data: hourlyData,
                    borderColor: '#3B82F6', backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    borderWidth: 2, tension: 0.4, fill: true, pointRadius: 0, pointHoverRadius: 6
                },
                {
                    label: 'Errors (4xx)', data: errorData,
                    borderColor: '#EF4444', backgroundColor: 'transparent',
                    borderWidth: 2, borderDash: [5, 5], tension: 0.4, pointRadius: 0, pointHoverRadius: 6
                }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { position: 'top', align: 'end', labels: { boxWidth: 10, usePointStyle: true } },
                tooltip: { backgroundColor: 'rgba(11, 14, 20, 0.9)', titleColor: '#fff', bodyColor: '#94A3B8', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1, padding: 10 }
            },
            scales: {
                x: { grid: { color: 'rgba(255, 255, 255, 0.05)', drawBorder: false }, ticks: { maxTicksLimit: 12 } },
                y: { grid: { color: 'rgba(255, 255, 255, 0.05)', drawBorder: false }, beginAtZero: true }
            }
        }
    });
}

/* ================= EVENT HISTORY MODULE ================= */
function setupFilters() {
    const serviceFilter = document.getElementById('filterService');
    const statusFilter = document.getElementById('filterStatus');
    const searchFilter = document.getElementById('filterSearch');

    const applyFilters = () => {
        const svc = serviceFilter.value;
        const stat = statusFilter.value;
        const term = searchFilter.value.toLowerCase();

        filteredLogs = allLogs.filter(log => {
            if (svc !== 'All' && log.service !== svc) return false;
            if (stat !== 'All' && log.status !== stat) return false;
            if (term && !(
                log.userIdentity.toLowerCase().includes(term) ||
                log.sourceIp.includes(term) ||
                log.eventName.toLowerCase().includes(term) ||
                log.id.toLowerCase().includes(term)
            )) {
                return false;
            }
            return true;
        });
        renderHistoryTable();
    };

    if (serviceFilter) serviceFilter.addEventListener('change', applyFilters);
    if (statusFilter) statusFilter.addEventListener('change', applyFilters);
    if (searchFilter) searchFilter.addEventListener('input', applyFilters);
}

function renderHistoryTable() {
    // Show top 25 of filtered logs in this page (mock pagination)
    renderTableList('historyEventsTableBody', filteredLogs.slice(0, 25));
}

/* ================= INSIGHTS & ALERTS MODULE ================= */
let generatedAlerts = [];

function calculateAlerts() {
    generatedAlerts = [];
    
    // Rule 1: IP address 192.168.1.45 causing many denied errors
    const errorLogsIP = allLogs.filter(l => l.status === 'AccessDenied' && l.sourceIp === '192.168.1.45');
    if (errorLogsIP.length > 3) {
        generatedAlerts.push({
            type: 'critical',
            title: 'Multiple AccessDenied Errors from Suspicious IP',
            desc: `IP Address <span class="mono-text">192.168.1.45</span> triggered ${errorLogsIP.length} AccessDenied events across multiple services. Possible brute force attempt.`,
            meta: `Discovered in last 24h • High Severity`
        });
    }

    // Rule 2: Sensitive Operation Detected
    const recentStopLogging = allLogs.find(l => l.eventName === 'StopLogging');
    if (recentStopLogging) {
        generatedAlerts.push({
            type: 'critical',
            title: 'CloudTrail Logging Stopped',
            desc: `User <span class="mono-text">${recentStopLogging.userIdentity}</span> invoked StopLogging. This prevents further auditing and requires immediate review.`,
            meta: `Event ID: ${recentStopLogging.id} • ${timeAgo(recentStopLogging.eventTime)}`
        });
    }

    // Rule 3: IAM modifications
    const attachPolicyEvents = allLogs.filter(l => l.eventName === 'AttachUserPolicy');
    if (attachPolicyEvents.length > 0) {
        generatedAlerts.push({
            type: 'warning',
            title: 'IAM Policy Attachments Detected',
            desc: `Detected ${attachPolicyEvents.length} AttachUserPolicy events today. Privilege escalation monitoring advised.`,
            meta: `Low/Medium Severity`
        });
    }

    // Update nav badge
    const badge = document.getElementById('alertsBadge');
    if (badge) {
        badge.innerText = generatedAlerts.length.toString();
        badge.style.display = generatedAlerts.length > 0 ? 'inline-block' : 'none';
    }
    const alertCountBadge = document.getElementById('alertCountBadge');
    if(alertCountBadge) alertCountBadge.innerText = generatedAlerts.length.toString();
    
    // Insights Calculations
    calculateInsights();
}

function calculateInsights() {
    // Most active user
    const usersCount = {};
    allLogs.forEach(l => { usersCount[l.userIdentity] = (usersCount[l.userIdentity] || 0) + 1; });
    let topUser = null, topUserCount = 0;
    for (let u in usersCount) {
        if (usersCount[u] > topUserCount) { topUser = u; topUserCount = usersCount[u]; }
    }
    const insightTopUser = document.getElementById('insight-top-user');
    if (insightTopUser) {
        insightTopUser.innerHTML = `
            <span class="mono-text">${topUser}</span>
            <span class="text-secondary">${topUserCount} API Calls (Ranked #1)</span>
        `;
    }

    // Top Error service
    const errServiceCount = {};
    allLogs.forEach(l => {
        if (l.status === 'AccessDenied') { errServiceCount[l.service] = (errServiceCount[l.service] || 0) + 1; }
    });
    let topErrSvc = null, topErrCount = 0;
    for (let s in errServiceCount) {
        if (errServiceCount[s] > topErrCount) { topErrSvc = s; topErrCount = errServiceCount[s]; }
    }
    const insightErrService = document.getElementById('insight-error-service');
    if (insightErrService) {
        if (topErrSvc) {
            const sc = AWS_SERVICES.find(s=>s.name === topErrSvc).iconColor;
            insightErrService.innerHTML = `
                <span class="service-tag">
                    <div class="service-icon" style="background-color: ${sc}20; border: 1px solid ${sc}"></div>
                    ${topErrSvc}
                </span>
                <span class="text-secondary text-red">${topErrCount} AccessDenied blocks</span>
            `;
        } else {
            insightErrService.innerHTML = '<span>No errors detected</span>';
        }
    }
}

function renderAlerts() {
    const alertsFeedBody = document.getElementById('alertsFeedBody');
    if (!alertsFeedBody) return;
    
    alertsFeedBody.innerHTML = '';
    
    if (generatedAlerts.length === 0) {
        alertsFeedBody.innerHTML = `
            <div class="alert-item empty-state">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                <span>No active alerts detected. Everything is secure.</span>
            </div>
        `;
        return;
    }

    generatedAlerts.forEach(alert => {
        let iconHtml = '';
        if (alert.type === 'critical') {
            iconHtml = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent-red)" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
        } else {
            iconHtml = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent-orange)" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`;
        }

        const alertEl = document.createElement('div');
        alertEl.className = `alert-item ${alert.type}`;
        alertEl.innerHTML = `
            <div class="alert-icon">${iconHtml}</div>
            <div class="alert-content">
                <div class="alert-title">${alert.title}</div>
                <div class="alert-desc">${alert.desc}</div>
                <div class="alert-meta">${alert.meta}</div>
            </div>
            <div style="margin-left:auto;">
                <button class="btn btn-outline" style="font-size: 0.75rem; padding: 0.25rem 0.6rem;">Investigate</button>
            </div>
        `;
        alertsFeedBody.appendChild(alertEl);
    });
}

/* ================= IAM ACTIVITY MODULE ================= */
function renderIAMModule() {
    const iamLogs = allLogs.filter(l => l.service === 'IAM');
    
    document.getElementById('kpi-iam-total').innerText = iamLogs.length;
    
    const failedLogins = iamLogs.filter(l => l.status === 'AccessDenied').length;
    document.getElementById('kpi-iam-failed').innerText = failedLogins;
    
    const privilegeChanges = iamLogs.filter(l => l.eventName === 'AttachUserPolicy').length;
    document.getElementById('kpi-iam-priv').innerText = privilegeChanges;

    const tableBody = document.getElementById('iamEventsTableBody');
    if (tableBody) {
        tableBody.innerHTML = '';
        iamLogs.slice(0, 15).forEach(log => {
            const tr = document.createElement('tr');
            let badgeClass = 'badge-success';
            if (log.status === 'AccessDenied') badgeClass = 'badge-error';
            
            tr.innerHTML = `
                <td class="text-secondary">${timeAgo(log.eventTime)}</td>
                <td><span class="mono-text">${log.eventName}</span></td>
                <td><span class="mono-text">${log.userIdentity}</span></td>
                <td><span class="text-secondary">${log.sourceIp}</span></td>
                <td><span class="badge-status ${badgeClass}">${log.status}</span></td>
            `;
            tableBody.appendChild(tr);
        });
    }
}

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    setupLogin();
    setupNavigation();
    setupFilters();
    updateDashboardData();
});
