async function handleLogin(event) {
    if (event) event.preventDefault();
    const tenantId = document.getElementById("tenantInput").value.trim();
    const apiKey = document.getElementById("apiKeyInput").value.trim();
    const errorBox = document.getElementById("loginError");
    const loginBtn = document.getElementById("loginBtn");

    errorBox.style.display = "none";
    loginBtn.textContent = "Verifying...";

    const ok = await fetchMetricsAndRender(tenantId, apiKey);
    loginBtn.textContent = "Access Live Dashboard";

    if (ok) {
        sessionStorage.setItem("gr_tenantId", tenantId);
        sessionStorage.setItem("gr_apiKey", apiKey);
        document.getElementById("loginGate").style.display = "none";
        document.getElementById("dashboardView").style.display = "block";
    } else {
        errorBox.style.display = "block";
    }
}

async function fetchMetricsAndRender(tenantId, apiKey) {
    try {
        const response = await fetch("/api/tasks/metrics", {
            headers: {
                "X-Tenant-Id": tenantId,
                "X-Api-Key": apiKey
            }
        });

        if (!response.ok) return false;

        const data = await response.json();
        const totalGrams = data.cumulativeCarbonEmissionsSavedGrams ?? 0;
        const totalKg = (totalGrams / 1000).toFixed(2);
        const treesSaved = Math.max(Math.round(totalGrams / 21770), 0);

        document.getElementById("activeTenantLabel").textContent = "Active Tenant: " + (data.tenantId || tenantId);
        document.getElementById("totalJobs").textContent = data.totalOptimizedJobsCount ?? 0;
        document.getElementById("totalCarbon").textContent = totalGrams.toFixed(2) + " g CO2e";
        document.getElementById("totalCarbonKgSub").textContent = totalKg + " kg CO2e • Verified Scope 2/3 savings";
        document.getElementById("treeEquivalentSub").textContent = "~" + treesSaved + " mature trees/yr absorbed equivalent";

        const logs = data.recentTransactionsLog || [];
        if (logs.length > 0) {
            const totalBase = logs.reduce((s, t) => s + (t.baselineCarbonIntensity || 0), 0);
            const totalOpt = logs.reduce((s, t) => s + (t.optimizedCarbonIntensity || 0), 0);
            const pct = totalBase > 0 ? (((totalBase - totalOpt) / totalBase) * 100).toFixed(1) : "0.0";
            document.getElementById("avgReductionPct").textContent = "-" + pct + "%";
        }

        const snippetBox = document.getElementById("apiSnippetBox");
        if (snippetBox) {
            snippetBox.textContent =
                '# One-time pipeline wrapper (replace sample values with your dynamic job variables)\n' +
                'curl -s -X POST "' + window.location.origin + '/api/tasks/route" \\\n' +
                '  -H "Content-Type: application/json" \\\n' +
                '  -H "X-Tenant-Id: ' + tenantId + '" \\\n' +
                '  -H "X-Api-Key: ' + apiKey + '" \\\n' +
                '  -d \'{"clientName":"$JOB_NAME","taskType":"DatabaseBackup","dataSizeInGB":12.5,"maxDeferralHours":6}\'';
        }

        const tbody = document.getElementById("tasksTableBody");
        if (tbody) {
            tbody.innerHTML = "";
            logs.forEach(t => {
                const tr = document.createElement("tr");
                tr.innerHTML =
                    "<td class='mono' style='color:#94a3b8;'>#" + t.id + "</td>" +
                    "<td style='font-weight:500;'>" + t.clientName + "</td>" +
                    "<td>" + t.taskType + "</td>" +
                    "<td class='mono'>" + t.dataSizeInGB + " GB</td>" +
                    "<td class='mono'><span style='color:#94a3b8;'>" + t.baselineCarbonIntensity + "</span> &rarr; <strong style='color:#34d399;'>" + t.optimizedCarbonIntensity + "</strong></td>" +
                    "<td class='mono' style='color:#34d399; font-weight:600;'>+" + t.predictedCarbonSavedGrams + " g</td>" +
                    "<td><span class='status-pill'>" + t.status + "</span></td>";
                tbody.appendChild(tr);
            });
        }

        const chartBox = document.getElementById("carbonChart");
        if (chartBox && logs.length > 0) {
            const recent = logs.slice(0, 8).reverse();
            const maxVal = Math.max(...recent.map(t => Math.max(t.baselineCarbonIntensity, t.optimizedCarbonIntensity)), 250);
            chartBox.innerHTML = recent.map(t => {
                const bH = Math.max(Math.round((t.baselineCarbonIntensity / maxVal) * 125), 8);
                const oH = Math.max(Math.round((t.optimizedCarbonIntensity / maxVal) * 125), 8);
                return '<div style="flex:1; text-align:center;">' +
                    '<div style="display:flex; justify-content:center; align-items:flex-end; gap:6px; height:140px;">' +
                    '<div style="display:flex; flex-direction:column; align-items:center;">' +
                    '<span style="font-size:10px; font-family:var(--font-mono); color:#94a3b8; margin-bottom:4px;">' + t.baselineCarbonIntensity + '</span>' +
                    '<div title="Baseline: ' + t.baselineCarbonIntensity + ' gCO2/kWh" style="width:16px; height:' + bH + 'px; background:#475569; border-radius:4px 4px 0 0;"></div>' +
                    '</div>' +
                    '<div style="display:flex; flex-direction:column; align-items:center;">' +
                    '<span style="font-size:10px; font-family:var(--font-mono); color:#34d399; margin-bottom:4px;">' + t.optimizedCarbonIntensity + '</span>' +
                    '<div title="Optimized: ' + t.optimizedCarbonIntensity + ' gCO2/kWh" style="width:16px; height:' + oH + 'px; background:linear-gradient(180deg, #34d399 0%, #059669 100%); box-shadow:0 0 12px rgba(16,185,129,0.28); border-radius:4px 4px 0 0;"></div>' +
                    '</div>' +
                    '</div>' +
                    '<div style="font-size:11px; font-family:var(--font-mono); color:#94a3b8; margin-top:8px;">#' + t.id + '</div>' +
                    '</div>';
            }).join("");
        }

        return true;
    } catch (e) {
        console.error(e);
        return false;
    }
}
async function refreshDashboardData() {
    const tenantId = sessionStorage.getItem("gr_tenantId");
    const apiKey = sessionStorage.getItem("gr_apiKey");
    if (!tenantId || !apiKey) return;

    const syncBtn = document.querySelector('button[onclick="refreshDashboardData()"]');
    if (syncBtn) {
        syncBtn.textContent = "Syncing...";
        syncBtn.disabled = true;
    }

    const ok = await fetchMetricsAndRender(tenantId, apiKey);

    if (syncBtn) {
        syncBtn.disabled = false;
        syncBtn.textContent = ok ? "Synced ✓" : "Sync Failed";
        setTimeout(() => { syncBtn.textContent = "Sync Telemetry"; }, 2000);
    }
}

function copyIntegrationSnippet() {
    const box = document.getElementById("apiSnippetBox");
    const btn = document.getElementById("copySnippetBtn");
    if (!box) return;
    navigator.clipboard.writeText(box.textContent);
    if (btn) {
        btn.textContent = "Copied ✓";
        setTimeout(() => { btn.textContent = "Copy cURL Wrapper"; }, 2000);
    }
}

function filterWorkloadTable() {
    const query = (document.getElementById("tableSearchInput")?.value || "").toLowerCase();
    const rows = document.querySelectorAll("#tasksTableBody tr");
    rows.forEach(row => {
        row.style.display = row.textContent.toLowerCase().includes(query) ? "" : "none";
    });
}

async function downloadAuthenticatedCsv() {
    const tenantId = sessionStorage.getItem("gr_tenantId");
    const apiKey = sessionStorage.getItem("gr_apiKey");
    if (!tenantId || !apiKey) return;

    const response = await fetch("/api/tasks/export/csv", {
        headers: {
            "X-Tenant-Id": tenantId,
            "X-Api-Key": apiKey
        }
    });

    if (!response.ok) {
        alert("Unable to download CSV. Please verify your credentials.");
        return;
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "greenrouting-esg-audit-" + tenantId + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
}
function downloadExecutiveCertificate() {
    const tenantId = sessionStorage.getItem("gr_tenantId") || "default-tenant";
    const totalJobs = document.getElementById("totalJobs").textContent;
    const totalCarbonGrams = parseFloat(document.getElementById("totalCarbon").textContent) || 0;
    const totalCarbonKg = (totalCarbonGrams / 1000).toFixed(2);
    const issueDate = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
    const certId = "GRS-" + tenantId.toUpperCase() + "-" + new Date().getFullYear();

    const certWin = window.open("", "_blank", "width=850,height=950");
    certWin.document.write(
        "<!DOCTYPE html><html><head><title>Executive ESG Audit Certificate - " + tenantId + "</title>" +
        "<style>" +
        "body{font-family:'Segoe UI',Arial,sans-serif;color:#1e293b;padding:40px;max-width:780px;margin:auto;}" +
        ".header{border-bottom:4px solid #10b981;padding-bottom:16px;margin-bottom:28px;display:flex;justify-content:space-between;align-items:flex-end;}" +
        ".title{font-size:22px;font-weight:700;color:#065f46;margin:0;}" +
        ".sub{font-size:12px;color:#64748b;margin-top:4px;}" +
        ".meta{text-align:right;font-size:12px;color:#475569;}" +
        ".hero{background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;padding:24px;margin-bottom:26px;text-align:center;}" +
        ".hero-num{font-size:38px;font-weight:800;color:#059669;margin:6px 0;}" +
        ".grid{display:flex;gap:16px;margin-bottom:26px;}" +
        ".box{flex:1;border:1px solid #e2e8f0;border-radius:8px;padding:16px;background:#f8fafc;}" +
        ".box-label{font-size:12px;color:#64748b;}" +
        ".box-val{font-size:20px;font-weight:700;color:#0f172a;margin-top:4px;}" +
        ".attestation{font-size:13px;line-height:1.6;color:#334155;background:#ffffff;border-left:4px solid #065f46;padding:14px 18px;margin-bottom:30px;}" +
        ".footer{border-top:1px solid #cbd5e1;padding-top:14px;font-size:11.5px;color:#64748b;display:flex;justify-content:space-between;}" +
        "</style></head><body>" +
        "<div class='header'><div><h1 class='title'>GreenRouting Technologies</h1>" +
        "<div class='sub'>Scope 2 / Scope 3 Compute Carbon Reduction Certificate</div></div>" +
        "<div class='meta'><div><strong>Certificate ID:</strong> " + certId + "</div>" +
        "<div><strong>Tenant:</strong> " + tenantId + "</div>" +
        "<div><strong>Date Issued:</strong> " + issueDate + "</div></div></div>" +
        "<div class='hero'><div style='font-size:13px;font-weight:600;color:#065f46;'>VERIFIED CUMULATIVE CARBON EMISSIONS AVOIDED</div>" +
        "<div class='hero-num'>" + totalCarbonKg + " kg CO2e</div>" +
        "<div style='font-size:12.5px;color:#475569;'>(" + totalCarbonGrams.toFixed(2) + " grams CO2e verified across live grid telemetry windows)</div></div>" +
        "<div class='grid'><div class='box'><div class='box-label'>Optimized Batch Workloads</div><div class='box-val'>" + totalJobs + " Jobs</div></div>" +
        "<div class='box'><div class='box-label'>Telemetry Source</div><div class='box-val'>Live Grid Telemetry</div></div>" +
        "<div class='box'><div class='box-label'>Audit Ledger Status</div><div class='box-val'>Verified &amp; Reconciled</div></div></div>" +
        "<div class='attestation'><strong>Compliance &amp; Audit Attestation:</strong><br/>" +
        "This certificate verifies that the cloud compute workloads registered under Tenant ID <strong>" + tenantId + "</strong> were dynamically scheduled into low-carbon national grid windows via GreenRoutingSystem. Transaction-level timestamps, baseline vs. optimized grid carbon intensities (gCO2/kWh), and workload volumes are preserved in the accompanying CSV audit ledger for external SECR, CSRD, DFM/ADX ESG, and ISO-14064 verification.</div>" +
        "<div class='footer'><span>GreenRouting Technologies (UDYAM-KL-03-0046444)</span><span>greenroutingtech.com &bull; alenmathew@greenroutingtech.com</span></div>" +
        "</body></html>"
    );
    certWin.document.close();
    certWin.focus();
    setTimeout(function () { certWin.print(); }, 250);
}

function logoutClient() {
    sessionStorage.removeItem("gr_tenantId");
    sessionStorage.removeItem("gr_apiKey");
    document.getElementById("dashboardView").style.display = "none";
    document.getElementById("loginGate").style.display = "flex";
    document.getElementById("apiKeyInput").value = "";
}

window.addEventListener("DOMContentLoaded", async () => {
    const savedTenant = sessionStorage.getItem("gr_tenantId");
    const savedKey = sessionStorage.getItem("gr_apiKey");
    if (savedTenant && savedKey) {
        const ok = await fetchMetricsAndRender(savedTenant, savedKey);
        if (ok) {
            document.getElementById("loginGate").style.display = "none";
            document.getElementById("dashboardView").style.display = "block";
        }
    }
});
