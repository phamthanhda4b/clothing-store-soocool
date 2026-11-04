import { api, fmt } from '../utils.js';

export async function init() {
    await loadDashboard();
}

export async function loadDashboard() {
    try {
        const [today, week, month, year, chartData, bestWeek, bestMonth, summary, orderStatus, paymentMethod] = await Promise.all([
            api('/invoices/stats/today'),
            api('/invoices/stats/week'),
            api('/invoices/stats/month'),
            api('/invoices/stats/year'),
            api('/invoices/stats/month-chart'),
            api('/invoices/stats/best-seller?period=week'),
            api('/invoices/stats/best-seller?period=month'),
            api('/invoices/stats/summary'),
            api('/invoices/stats/order-status'),
            api('/invoices/stats/payment-method')
        ]);
        
        setElText('statDay', fmt(today.total || 0));
        setElText('statOrders', (today.count || 0) + ' đơn hàng');
        setElText('statWeek', fmt(week.total || 0));
        setElText('statMonth', fmt(month.total || 0));
        setElText('statYear', fmt(year.total || 0));

        setElText('statProducts', summary.products || 0);
        setElText('statCustomers', summary.customers || 0);
        setElText('statEmployees', summary.employees || 0);

        renderBestSeller('bestSellerWeek', bestWeek);
        renderBestSeller('bestSellerMonth', bestMonth);
        checkLowStock();
        
        renderMonthChart(chartData);
        renderOrderStatusChart(orderStatus);
        renderPaymentMethodChart(paymentMethod);
    } catch (e) { console.error('Dashboard error:', e); }
}

let revenueChartInstance = null;

function renderMonthChart(chartData) {
    const ctx = document.getElementById('revenueMonthChart');
    if (!ctx) return;

    if (revenueChartInstance) {
        revenueChartInstance.destroy();
    }

    const labels = chartData.map(d => `Ngày ${d.day}`);
    const data = chartData.map(d => d.revenue);

    revenueChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Doanh thu (VNĐ)',
                data: data,
                borderColor: '#C9A84C', // var(--gold)
                backgroundColor: 'rgba(201, 168, 76, 0.1)',
                borderWidth: 2,
                pointBackgroundColor: '#C9A84C',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6,
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            let label = context.dataset.label || '';
                            if (label) {
                                label += ': ';
                            }
                            if (context.parsed.y !== null) {
                                label += new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(context.parsed.y);
                            }
                            return label;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            if (value >= 1000000) {
                                return (value / 1000000) + 'M';
                            } else if (value >= 1000) {
                                return (value / 1000) + 'k';
                            }
                            return value;
                        }
                    },
                    grid: {
                        color: 'rgba(0, 0, 0, 0.05)'
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

function setElText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}

function renderBestSeller(id, best) {
    const card = document.getElementById(id);
    if (!card) return;
    if (best && best.name) {
        const fallbackUrl = best.imageUrls && best.imageUrls.length > 1 ? best.imageUrls[1] : 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=1000';
        card.innerHTML = `
        <div class="best-seller-img">
            ${best.imageUrl ? `<img src="${best.imageUrl}" onerror="if (this.src !== '${fallbackUrl}') { this.src = '${fallbackUrl}'; }" style="width:100%;height:100%;object-fit:cover;border-radius:8px"/>` : '👔'}
        </div>
        <div class="best-seller-info">
            <h4>${best.name}</h4>
            <p class="num-font" style="color:var(--gold);font-weight:600">${fmt(best.price)}</p>
            <p>Đã bán: <b class="num-font">${best.totalSold}</b> sản phẩm</p>
        </div>`;
    } else {
        card.innerHTML = `<div class="best-seller-img placeholder">📊</div><div class="best-seller-info"><h4>${id === 'bestSellerWeek' ? 'Tuần này' : 'Tháng này'}</h4><p>Chưa có dữ liệu</p></div>`;
    }
}

async function checkLowStock() {
    try {
        const list = await api('/products/low-stock');
        const tb = document.getElementById('lowStockTable');
        if (!tb) return;
        tb.innerHTML = list.map(p => `
            <tr>
                <td>${p.productName}</td>
                <td class="num-font">${p.stock}</td>
                <td><span class="status-badge status-SAP_HET">Sắp hết</span></td>
            </tr>
        `).join('');
    } catch (e) { }
}

// ===== BIỂU ĐỒ TRÒN =====
const PIE_COLORS_STATUS  = ['#4A90E2','#F5A623','#7ED321','#D0021B','#9B59B6'];
const PIE_COLORS_PAYMENT = ['#2ECC71','#3498DB','#E67E22','#E74C3C','#9B59B6'];
let orderStatusChartInstance  = null;
let paymentMethodChartInstance = null;

function renderDoughnutChart(canvasId, legendId, labels, data, colors, centerLabel) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    if (canvasId === 'orderStatusChart'  && orderStatusChartInstance)  { orderStatusChartInstance.destroy();  orderStatusChartInstance  = null; }
    if (canvasId === 'paymentMethodChart' && paymentMethodChartInstance) { paymentMethodChartInstance.destroy(); paymentMethodChartInstance = null; }

    const total = data.reduce((a, b) => a + b, 0);
    const inst = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{ data, backgroundColor: colors.slice(0, data.length), borderColor:'#fff', borderWidth:3, hoverOffset:8 }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (c) => {
                            const pct = total > 0 ? ((c.parsed / total) * 100).toFixed(1) : 0;
                            return ` ${c.label}: ${c.parsed.toLocaleString('vi-VN')} (${pct}%)`;
                        }
                    }
                }
            }
        },
        plugins: [{
            id: 'centerText',
            afterDraw(chart) {
                const { ctx: c, chartArea:{left,top,right,bottom} } = chart;
                const cx = (left+right)/2, cy = (top+bottom)/2;
                c.save();
                c.textAlign='center'; c.textBaseline='middle';
                c.fillStyle='#333'; c.font='bold 22px Montserrat,sans-serif';
                c.fillText(total.toLocaleString('vi-VN'), cx, cy-10);
                c.font='11px Montserrat,sans-serif'; c.fillStyle='#888';
                c.fillText(centerLabel, cx, cy+12);
                c.restore();
            }
        }]
    });

    if (canvasId === 'orderStatusChart')  orderStatusChartInstance  = inst;
    if (canvasId === 'paymentMethodChart') paymentMethodChartInstance = inst;

    const legendEl = document.getElementById(legendId);
    if (legendEl) {
        legendEl.innerHTML = labels.map((lbl, i) => {
            const pct = total > 0 ? ((data[i]/total)*100).toFixed(1) : 0;
            return `<span style="display:inline-flex;align-items:center;gap:5px;font-size:0.75rem;color:#444;background:#f5f5f5;padding:3px 9px;border-radius:20px;">
                <span style="width:10px;height:10px;border-radius:50%;background:${colors[i]};flex-shrink:0;"></span>
                ${lbl} <b>${pct}%</b></span>`;
        }).join('');
    }
}

function renderOrderStatusChart(data) {
    if (!Array.isArray(data) || !data.length) return;
    renderDoughnutChart('orderStatusChart','orderStatusLegend',
        data.map(d=>d.label), data.map(d=>Number(d.count)), PIE_COLORS_STATUS, 'đơn hàng');
}

function renderPaymentMethodChart(data) {
    if (!Array.isArray(data) || !data.length) return;
    const labels = data.map(d => {
        const l = (d.label||'').toUpperCase();
        if (l==='CASH') return 'Tiền mặt';
        if (l==='BANK_TRANSFER'||l==='BANKING') return 'Chuyển khoản';
        return d.label;
    });
    renderDoughnutChart('paymentMethodChart','paymentMethodLegend',
        labels, data.map(d=>Number(d.total)), PIE_COLORS_PAYMENT, 'VNĐ');
}
