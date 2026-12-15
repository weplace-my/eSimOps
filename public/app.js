// Display labels only. The backend still uses WEB, SP and LZ.
function platformName(code) {
    const names = { WEB: 'Website', SP: 'Shopee', LZ: 'Lazada' };
    return names[code] || code;
}

function formatNumber(value) {
    return Number(value).toFixed(2);
}
