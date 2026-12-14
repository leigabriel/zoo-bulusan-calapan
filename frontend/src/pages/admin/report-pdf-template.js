// Builds the printable (Save as PDF) document for the Admin Reports page.
// Pure string output so it can be rendered in an iframe or tested on its own.

export const SIGNATORY_NAME = 'EnP. NEPO JEROME G. BENTER';
// Row budget per page. Rows are single-line (long names are clipped), so these
// capacities are exact and the report never runs past two pages.
export const SINGLE_PAGE_MAX_ROWS = 5;
export const FIRST_PAGE_ROWS = 12;
export const MAX_GROUP_ROWS = 24;

// A4 with 18mm top, 20mm bottom and 20mm side margins.
const PAGE_WIDTH_MM = 210;
const PAGE_HEIGHT_MM = 297;
const MARGIN_TOP_MM = 18;
const MARGIN_BOTTOM_MM = 20;
const MARGIN_SIDE_MM = 20;
export const CONTENT_WIDTH_MM = PAGE_WIDTH_MM - MARGIN_SIDE_MM * 2;
export const CONTENT_HEIGHT_MM = PAGE_HEIGHT_MM - MARGIN_TOP_MM - MARGIN_BOTTOM_MM;

export const escapeHtml = (value) => String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const peso = (value) => `₱${Number(value || 0).toLocaleString('en-PH')}`;
const count = (value) => Number(value || 0).toLocaleString('en-PH');
const pad = (n) => String(n).padStart(2, '0');

export const buildReferenceNumber = (date) =>
    `BZ-RPT-${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`;

// Keeps the document within two pages: the first rows stay as they are and the
// remainder is folded into one "All other classifications" line.
export const limitGroups = (groups, max = MAX_GROUP_ROWS) => {
    if (groups.length <= max) return groups;
    const kept = groups.slice(0, max - 1);
    const rest = groups.slice(max - 1);
    const statuses = [...new Set(rest.map((row) => row.status))];
    kept.push({
        type: 'All other classifications',
        status: statuses.length === 1 ? statuses[0] : 'Various',
        records: rest.reduce((sum, row) => sum + row.records, 0),
        quantity: rest.reduce((sum, row) => sum + row.quantity, 0),
        amount: rest.reduce((sum, row) => sum + row.amount, 0),
    });
    return kept;
};

export const buildReportHtml = ({
    title,
    startLabel,
    endLabel,
    generatedAt,
    recordCount,
    metrics,
    groups,
    totals,
    origin = '',
    filename,
    singlePageMaxRows = SINGLE_PAGE_MAX_ROWS,
}) => {
    const rows = limitGroups(groups);
    const reference = buildReferenceNumber(generatedAt);
    const generatedLabel = generatedAt.toLocaleString('en-US', {
        month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
    });

    const singlePage = rows.length <= singlePageMaxRows;
    const firstRows = singlePage ? rows : rows.slice(0, FIRST_PAGE_ROWS);
    const nextRows = singlePage ? [] : rows.slice(FIRST_PAGE_ROWS);

    const rowHtml = (list, offset) => list.map((row, index) => `<tr>
        <td class="idx">${offset + index + 1}</td>
        <td class="clip" title="${escapeHtml(row.type)}">${escapeHtml(row.type)}</td>
        <td class="clip">${escapeHtml(row.status)}</td>
        <td class="num">${count(row.records)}</td>
        <td class="num">${count(row.quantity)}</td>
        <td class="num">${peso(row.amount)}</td>
    </tr>`).join('');

    const tableHead = '<thead><tr><th class="idx">No.</th><th>Classification</th><th>Status</th><th class="num">Records</th><th class="num">Quantity</th><th class="num">Amount</th></tr></thead>';
    const totalRow = `<tfoot><tr><td colspan="3">Total</td><td class="num">${count(totals.records)}</td><td class="num">${count(totals.quantity)}</td><td class="num">${peso(totals.amount)}</td></tr></tfoot>`;
    const table = (list, offset, withTotal) => `<table class="data fixed">${tableHead}<tbody>${rowHtml(list, offset)}</tbody>${withTotal ? totalRow : ''}</table>`;

    const metricCells = metrics.map(([label]) => `<th class="num">${escapeHtml(label)}</th>`).join('');
    const metricValues = metrics.map(([, value]) => `<td class="num big">${escapeHtml(value)}</td>`).join('');

    const letterhead = `<header class="letterhead">
        <img src="${escapeHtml(origin)}/images/bz-url-logo.png" alt="Bulusan Zoo logo" />
        <div class="org">
            <span class="name">BULUSAN ZOO</span>
            <span class="line">Barangay Bulusan, Calapan City, Oriental Mindoro</span>
            <span class="office">Office of the Zoo Administration</span>
        </div>
    </header>`;

    const remarks = `<p class="remarks"><strong>Remarks:</strong> ${count(recordCount)} record${recordCount === 1 ? '' : 's'} included. Amounts are in Philippine Pesos (₱). Record-level details are in the corresponding Excel export.</p>`;

    const signature = `<div class="signature">
        <div class="label">Certified correct:</div>
        <div class="sign"><img src="${escapeHtml(origin)}/images/signature-benter.png" alt="Signature" /></div>
        <div class="name">${escapeHtml(SIGNATORY_NAME)}</div>
        <div class="role">Authorized Signatory</div>
    </div>
    <div class="generated">Generated by WildSight on ${escapeHtml(generatedLabel)}</div>`;

    const firstPage = `<section class="page">
    ${letterhead}
    <div class="doc-title">
        <h1>${escapeHtml(title)}</h1>
        <p>For the period ${escapeHtml(startLabel)} to ${escapeHtml(endLabel)}</p>
    </div>
    <table class="ref">
        <tr><td class="k">Report No.</td><td>${escapeHtml(reference)}</td><td class="k">Date Generated</td><td>${escapeHtml(generatedLabel)}</td></tr>
    </table>

    <h2>I. Purpose</h2>
    <p>This report presents the consolidated operational records of Bulusan Zoo for the period stated above. It is prepared for administrative review, planning, and official reference.</p>

    <h2>II. Summary of Key Figures</h2>
    <table class="data"><thead><tr>${metricCells}</tr></thead><tbody><tr>${metricValues}</tr></tbody></table>

    <h2>III. Breakdown by Classification</h2>
    ${table(firstRows, 0, singlePage || nextRows.length === 0)}
    ${singlePage ? `${remarks}${signature}` : ''}
</section>`;

    const secondPage = singlePage ? '' : `<section class="page">
    <div class="running">Bulusan Zoo \u2014 ${escapeHtml(title)} \u2014 ${escapeHtml(reference)}</div>
    ${nextRows.length
        ? `<h2>III. Breakdown by Classification (continued)</h2>${table(nextRows, FIRST_PAGE_ROWS, true)}`
        : '<h2>IV. Remarks and Certification</h2>'}
    ${remarks}
    ${signature}
</section>`;

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(filename || `BulusanZoo-Report-${reference}`)}</title>
<style>
    @page {
        size: A4 portrait;
        margin: ${MARGIN_TOP_MM}mm ${MARGIN_SIDE_MM}mm ${MARGIN_BOTTOM_MM}mm;
        @bottom-center { content: "Page " counter(page) " of " counter(pages); font: 9pt 'Times New Roman', serif; color: #555; }
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #fff; }
    body { font-family: 'Times New Roman', Times, serif; color: #111; font-size: 11pt; line-height: 1.4; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .page { width: ${CONTENT_WIDTH_MM}mm; height: ${CONTENT_HEIGHT_MM - 1}mm; margin: 0 auto; display: flex; flex-direction: column; overflow: hidden; break-after: page; page-break-after: always; }
    .page:last-child { break-after: auto; page-break-after: auto; }
    .letterhead { display: flex; align-items: center; gap: 5mm; padding-bottom: 3mm; border-bottom: 2.5pt solid #14532d; position: relative; flex-shrink: 0; }
    .letterhead::after { content: ""; position: absolute; left: 0; right: 0; bottom: -4.5pt; border-bottom: 0.75pt solid #14532d; }
    .letterhead img { width: 21mm; height: 21mm; object-fit: contain; }
    .letterhead .org { flex: 1; text-align: center; padding-right: 21mm; }
    .org .name { display: block; font-size: 19pt; font-weight: 700; letter-spacing: 2.5pt; color: #14532d; }
    .org .line { display: block; font-size: 10.5pt; color: #333; }
    .org .office { display: block; margin-top: 1pt; font-size: 10.5pt; font-style: italic; color: #333; }
    .doc-title { margin: 7mm 0 0; text-align: center; }
    .doc-title h1 { margin: 0; font-size: 15pt; font-weight: 700; letter-spacing: 1.2pt; text-transform: uppercase; }
    .doc-title p { margin: 1mm 0 0; font-size: 11pt; color: #333; }
    .running { font-size: 9pt; color: #555; padding-bottom: 1.5mm; border-bottom: 0.75pt solid #9ca3af; margin-bottom: 1mm; }
    table { width: 100%; border-collapse: collapse; }
    .fixed { table-layout: fixed; }
    .ref { margin-top: 5mm; }
    .ref { table-layout: fixed; }
    .ref td { padding: 1.3mm 2mm; border: 0.75pt solid #777; font-size: 10.5pt; white-space: nowrap; }
    .ref td.k { width: 17%; background: #f1f5f2; font-weight: 700; }
    h2 { margin: 5mm 0 2mm; font-size: 11.5pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6pt; color: #14532d; border-bottom: 0.75pt solid #9ca3af; padding-bottom: 0.8mm; }
    p { margin: 0 0 2.5mm; text-align: justify; }
    .data th, .data td { border: 0.75pt solid #777; padding: 1.3mm 2mm; font-size: 10.5pt; text-align: left; vertical-align: middle; }
    .data th { background: #14532d; color: #fff; font-weight: 700; }
    .data td.num, .data th.num { text-align: right; white-space: nowrap; }
    .data td.big { font-size: 12pt; font-weight: 700; padding: 2.2mm 2mm; }
    .fixed th.idx, .fixed td.idx { width: 11mm; text-align: center; }
    .fixed th:nth-child(3), .fixed td:nth-child(3) { width: 27mm; }
    .fixed th:nth-child(4), .fixed td:nth-child(4) { width: 19mm; }
    .fixed th:nth-child(5), .fixed td:nth-child(5) { width: 21mm; }
    .fixed th:nth-child(6), .fixed td:nth-child(6) { width: 27mm; }
    .clip { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .data tfoot td { font-weight: 700; background: #f1f5f2; }
    .remarks { margin: 4mm 0 0; font-size: 10pt; color: #333; }
    .signature { margin-top: auto; align-self: flex-end; width: 78mm; text-align: center; flex-shrink: 0; }
    .signature .label { text-align: left; font-size: 10.5pt; margin-bottom: 0.5mm; }
    .signature .sign { height: 22mm; display: flex; align-items: flex-end; justify-content: center; }
    .signature img { max-height: 22mm; max-width: 66mm; object-fit: contain; }
    .signature .name { border-top: 1pt solid #111; margin-top: 1.5mm; padding-top: 1.2mm; font-size: 11.5pt; font-weight: 700; letter-spacing: 0.3pt; }
    .signature .role { font-size: 10pt; color: #333; }
    .generated { margin-top: 4mm; font-size: 8.5pt; color: #666; text-align: center; flex-shrink: 0; }
</style>
</head>
<body>
${firstPage}
${secondPage}
</body>
</html>`;
};

// Waits for fonts and images so nothing is missing when the print dialog opens.
// Returns the number of pages in the document.
export const prepareDocument = async (doc) => {
    await doc.fonts?.ready;
    await Promise.all([...doc.images].map((img) => (img.complete
        ? Promise.resolve()
        : new Promise((resolve) => { img.addEventListener('load', resolve, { once: true }); img.addEventListener('error', resolve, { once: true }); }))));
    return doc.querySelectorAll('.page').length;
};
