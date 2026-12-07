import { useState } from "react";
import WorkspaceLayout from "../components/WorkspaceLayout";
import { errorMessage } from "../api/client";
import { downloadCsv, printPage } from "../api/export";
import { analyticsReportRows, communityReportRows, decisionReportRows, pollReportRows } from "../api/reportData";

/* Every report is built from live data in the database. Excel = .csv download, PDF = browser "Save as PDF". */
const REPORTS = [
    ["Decision reports", "Options, status and the final ranking winner of each decision.", decisionReportRows, "decision-report.csv"],
    ["Poll results", "Final tallies for every poll on your decisions.", pollReportRows, "poll-results.csv"],
    ["Voting analytics", "Voters, total votes and the leading option per poll.", analyticsReportRows, "voting-analytics.csv"],
    ["Community reports", "Members and type of every community.", communityReportRows, "community-report.csv"],
];

export default function Reports() {
    const [preview, setPreview] = useState(null); // { title, rows }
    const [busy, setBusy] = useState("");
    const [error, setError] = useState("");

    const generate = async ([title, , build, file], kind) => {
        setError("");
        setBusy(title);
        try {
            const rows = await build();
            setPreview({ title, rows });
            if (kind === "excel") downloadCsv(file, rows);
            else setTimeout(printPage, 300); // wait for the preview table to draw, then open Save as PDF
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setBusy("");
        }
    };

    return (
        <WorkspaceLayout>
            <div className="print:hidden">
                <h1 className="text-3xl font-semibold">Reports and export</h1>
                <p className="mt-3 text-[#85849c]">Generate real reports from your data and download them as PDF or Excel.</p>

                {error && <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>}

                <div className="mt-8 grid auto-rows-fr gap-5 md:grid-cols-2 xl:grid-cols-4">
                    {REPORTS.map((report) => (
                        <div key={report[0]} className="flex h-full flex-col rounded-3xl border bg-white p-7">
                            <h2 className="min-h-14 text-xl font-semibold">{report[0]}</h2>
                            <p className="mt-2 flex-1 text-sm text-[#85849c]">{report[1]}</p>
                            <div className="mt-5 flex gap-3 pt-1">
                                <button disabled={busy === report[0]} onClick={() => generate(report, "pdf")}
                                        className="flex-1 rounded-xl border px-5 py-3 font-semibold hover:border-[#6957e8] disabled:opacity-60">PDF</button>
                                <button disabled={busy === report[0]} onClick={() => generate(report, "excel")}
                                        className="flex-1 rounded-xl border px-5 py-3 font-semibold hover:border-[#6957e8] disabled:opacity-60">Excel</button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <section className="mt-6 rounded-3xl bg-[#100f24] p-8 text-white print:mt-0 print:bg-white print:p-0 print:text-black">
                <p className="text-sm text-[#ffba45] print:text-black">Report preview</p>
                {!preview && <p className="mt-5 text-white/70">Click PDF or Excel on a report above. The data appears here.</p>}
                {preview && (
                    <>
                        <h2 className="mt-5 text-xl">{preview.title}</h2>
                        {preview.rows.length <= 1 && <p className="mt-6 text-white/70 print:text-black">No data yet. Create decisions and polls first.</p>}
                        {preview.rows.length > 1 && (
                            <div className="mt-6 overflow-x-auto">
                                <table className="w-full min-w-[560px] text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-white/20 text-[#ffba45] print:border-black print:text-black">
                                            {preview.rows[0].map((h) => <th key={h} className="py-3 pr-4">{h}</th>)}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {preview.rows.slice(1).map((row, i) => (
                                            <tr key={i} className="border-b border-white/10 print:border-gray-300">
                                                {row.map((value, j) => <td key={j} className="py-3 pr-4">{String(value)}</td>)}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </>
                )}
            </section>
        </WorkspaceLayout>
    );
}
