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
    const totalCarbonTonnes = (totalCarbonGrams / 1000000).toFixed(4);
    const avgReduction = document.getElementById("avgReductionPct") ? document.getElementById("avgReductionPct").textContent : "-30.0%";
    const issueDate = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
    const certId = "GRS-" + tenantId.toUpperCase() + "-" + new Date().getFullYear() + "-" + String(new Date().getMonth() + 1).padStart(2, "0");

    const periodStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    const periodEnd = new Date()
        .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

    const certWin = window.open("", "_blank", "width=900,height=1050");
    certWin.document.write(
        "<!DOCTYPE html><html><head><title>ESG Carbon Assurance Statement - " + tenantId + "</title>" +
        "<style>" +
        "@page{size:A4;margin:16mm 18mm;}" +
        "*{box-sizing:border-box;}" +
        "body{font-family:'Segoe UI',Helvetica,Arial,sans-serif;color:#0f172a;margin:0;padding:0;font-size:11.5px;line-height:1.45;background:#ffffff;}" +
        ".page{max-width:740px;margin:0 auto;padding:12px 0;}" +
        ".top-bar{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #065f46;padding-bottom:14px;margin-bottom:18px;}" +
        ".brand{font-size:19px;font-weight:800;color:#065f46;letter-spacing:-0.02em;margin:0;}" +
        ".doc-type{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;color:#475569;margin-top:3px;}" +
        ".doc-meta{text-align:right;font-size:11px;color:#334155;line-height:1.5;}" +
        ".summary-band{background:#f0fdf4;border:1.5px solid #86efac;border-radius:6px;padding:16px 20px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;}" +
        ".summary-left{max-width:62%;}" +
        ".summary-kicker{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#065f46;margin-bottom:4px;}" +
        ".summary-desc{font-size:11.5px;color:#334155;}" +
        ".summary-right{text-align:right;}" +
        ".big-figure{font-size:28px;font-weight:800;color:#059669;line-height:1.1;}" +
        ".sub-figure{font-size:10.5px;color:#475569;margin-top:3px;}" +
        ".kpi-strip{display:flex;gap:10px;margin-bottom:18px;}" +
        ".kpi{flex:1;border:1px solid #cbd5e1;border-radius:5px;padding:10px 12px;background:#f8fafc;}" +
        ".kpi-t{font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#64748b;}" +
        ".kpi-v{font-size:15px;font-weight:700;color:#0f172a;margin-top:3px;}" +
        "h4{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#065f46;margin:0 0 7px;padding-bottom:4px;border-bottom:1px solid #e2e8f0;}" +
        "table{width:100%;border-collapse:collapse;margin-bottom:16px;font-size:11px;}" +
        "th,td{border:1px solid #cbd5e1;padding:7px 10px;text-align:left;vertical-align:top;}" +
        "th{background:#f1f5f9;font-weight:700;color:#1e293b;width:34%;}" +
        ".attest-box{background:#f8fafc;border:1px solid #cbd5e1;border-left:4px solid #065f46;padding:11px 14px;margin-bottom:18px;font-size:11px;color:#334155;}" +
        ".sig-row{display:flex;justify-content:space-between;align-items:flex-end;margin-top:16px;padding-top:12px;border-top:1px solid #cbd5e1;}" +
        ".sig-block{font-size:11px;color:#334155;line-height:1.45;}" +
        ".stamp{border:1.5px solid #059669;color:#065f46;background:#ecfdf5;padding:6px 12px;border-radius:4px;font-size:10px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;text-align:center;}" +
        ".footer{margin-top:14px;font-size:10px;color:#64748b;display:flex;justify-content:space-between;}" +
        "</style></head><body><div class='page'>" +
        "<div class='top-bar'><div><div class='brand'>GreenRouting Technologies</div>" +
        "<div class='doc-type'>Statement of Carbon-Aware Cloud Compute Reduction</div></div>" +
        "<div class='doc-meta'><div><strong>Statement ID:</strong> " + certId + "</div>" +
        "<div><strong>Reporting Entity (Tenant):</strong> " + tenantId + "</div>" +
        "<div><strong>Reporting Period:</strong> " + periodStart + " &ndash; " + periodEnd + "</div>" +
        "<div><strong>Issue Date:</strong> " + issueDate + "</div></div></div>" +
        "<div class='summary-band'><div class='summary-left'>" +
        "<div class='summary-kicker'>Verified Location-Based Emissions Avoided</div>" +
        "<div class='summary-desc'>Net greenhouse gas emissions avoided by dynamically shifting deferrable cloud compute workloads into lower-carbon regional electricity grid windows.</div></div>" +
        "<div class='summary-right'><div class='big-figure'>" + totalCarbonKg + " kg CO2e</div>" +
        "<div class='sub-figure'>" + totalCarbonTonnes + " tCO2e (" + totalCarbonGrams.toFixed(2) + " g CO2e)</div></div></div>" +
        "<div class='kpi-strip'>" +
        "<div class='kpi'><div class='kpi-t'>Workloads Scheduled</div><div class='kpi-v'>" + totalJobs + " Batch Jobs</div></div>" +
        "<div class='kpi'><div class='kpi-t'>Mean Intensity Shift</div><div class='kpi-v'>" + avgReduction + " gCO2/kWh</div></div>" +
        "<div class='kpi'><div class='kpi-t'>SLA Circuit-Breaker</div><div class='kpi-v'>3.0s Failsafe (100%)</div></div>" +
        "<div class='kpi'><div class='kpi-t'>Audit Trail</div><div class='kpi-v'>Immutable CSV Ledger</div></div></div>" +
        "<h4>1. GHG Accounting Boundary &amp; Methodology Disclosures</h4>" +
        "<table>" +
        "<tr><th>GHG Protocol Scope &amp; Category</th><td>Scope 3, Category 1 (Purchased Cloud &amp; Compute Services) / Scope 2 Location-Based Equivalent</td></tr>" +
        "<tr><th>Quantification Methodology</th><td>Temporal Carbon-Intensity Differential: &Sigma; [Energy (kWh) &times; (Baseline Grid Intensity - Execution Window Grid Intensity)]</td></tr>" +
        "<tr><th>Primary Grid Telemetry Sources</th><td>UK National Energy System Operator (NESO) Carbon Intensity API, IEA &amp; UK DEFRA Conversion Factors</td></tr>" +
        "<tr><th>Regulatory Alignment</th><td>UK SECR, EU CSRD (ESRS E1), UK PPN 06/21, B-Corp Impact Assessment, UAE DFM/ADX ESG &amp; ISO 14064-1</td></tr>" +
        "<tr><th>Supporting Primary Evidence</th><td>Accompanying transaction-level CSV audit export (<code>greenrouting-esg-audit-" + tenantId + ".csv</code>)</td></tr>" +
        "</table>" +
        "<h4>2. Independent Assurance Attestation</h4>" +
        "<div class='attest-box'>This statement certifies that the batch compute workloads recorded under Tenant ID <strong>" + tenantId + "</strong> for the period <strong>" + periodStart + " to " + periodEnd + "</strong> were scheduled using real-time regional grid carbon intensity forecasts via GreenRoutingSystem. All baseline and post-routing carbon intensities (gCO2/kWh), workload data volumes (GB), and execution timestamps are preserved in the accompanying immutable CSV audit ledger for third-party financial and sustainability audit verification.</div>" +
        "<div class='sig-row'><div class='sig-block'><strong>Issued &amp; Verified By:</strong><br/>Alen Mathew, Principal Engineer &amp; Founder<br/>GreenRouting Technologies (MSME Reg: UDYAM-KL-03-0046444)</div>" +
        "<div class='stamp'>Verified Telemetry Ledger<br/>Audit-Ready Primary Data</div></div>" +
        "<div class='footer'><span>https://greenroutingtech.com &bull; alenmathew@greenroutingtech.com</span><span>Page 1 of 1 &bull; Generated via GreenRouting ESG Telemetry Engine</span></div>" +
        "</div></body></html>"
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
